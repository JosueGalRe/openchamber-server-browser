// i18n v1. Shared word for word with the maintainer's other extensions, which get any change made here too.
// English and Spanish: the locale, `t` over an extension's dictionaries (`en` the source,
// `es` typed after it), and Intl's formats. No framework: one binds `onLocaleChange`/`trackLocale`.

export const LOCALES = ["en", "es"] as const;
export type Locale = (typeof LOCALES)[number];
export type Params = Readonly<Record<string, string | number>>;

const match = (tag: string | null | undefined): Locale | null => {
  const base = tag?.trim().toLowerCase().split(/[-_]/)[0];
  return LOCALES.find((one) => one === base) ?? null;
};

/** A service's: the tag it was given (`query.locale`), else English. Never the machine's language. */
export const pickLocale = (tag: string | null | undefined): Locale => match(tag) ?? "en";

/** A frame's: the host's when it says one (English for a language we lack); else the browser's first we have. */
export const detectLocale = (hostLocale?: string | null): Locale => {
  if (hostLocale) return pickLocale(hostLocale);
  // Typed here, so the file needs no DOM types where it is shared with Node.
  const browser = globalThis as { navigator?: { languages?: readonly string[] } };
  return (browser.navigator?.languages ?? []).map(match).find((one) => one !== null) ?? "en";
};

let current: Locale = "en";
let track = (): void => {};
const listeners = new Set<(locale: Locale) => void>();

/** The locale now; what reads it is subscribed when a framework called `trackLocale`. */
export const getLocale = (): Locale => {
  track();
  return current;
};
export const setLocale = (locale: Locale): void => {
  if (locale === current) return;
  current = locale;
  for (const listener of listeners) listener(locale);
};
/** Returns the unsubscriber: React's `useSyncExternalStore(onLocaleChange, getLocale)`. */
export const onLocaleChange = (listener: (locale: Locale) => void): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
/** `read` runs on every `getLocale`, so a fine-grained framework (Solid: a signal) can subscribe. */
export const trackLocale = (read: () => void): void => {
  track = read;
};

type In = { locale?: Locale | undefined };
const made = new Map<string, unknown>();
const cached = <T>(kind: string, locale: Locale, options: object, make: () => T): T => {
  const key = `${kind} ${locale} ${JSON.stringify(options)}`;
  if (!made.has(key)) made.set(key, make());
  return made.get(key) as T;
};

export const formatNumber = (
  value: number,
  { locale = getLocale(), ...options }: Intl.NumberFormatOptions & In = {},
): string =>
  cached("n", locale, options, () => new Intl.NumberFormat(locale, options)).format(value);

export const formatDate = (
  at: number | Date,
  { locale = getLocale(), ...options }: Intl.DateTimeFormatOptions & In = {},
): string =>
  cached("d", locale, options, () => new Intl.DateTimeFormat(locale, options)).format(at);

/** `a, b and c`; `type: "disjunction"` for `a, b or c`. */
export const formatList = (
  items: readonly string[],
  { locale = getLocale(), ...options }: Intl.ListFormatOptions & In = {},
): string => cached("l", locale, options, () => new Intl.ListFormat(locale, options)).format(items);

const UNITS = [
  ["second", 60],
  ["minute", 60],
  ["hour", 24],
  ["day", 7],
  ["week", 4.35],
  ["month", 12],
  ["year", Number.POSITIVE_INFINITY],
] as const;

/** `5 minutes ago`, `yesterday`, `in 2 hours`: in the largest unit that fits. */
export const formatRelative = (
  at: number,
  {
    locale = getLocale(),
    now = Date.now(),
    ...options
  }: Intl.RelativeTimeFormatOptions & In & { now?: number } = {},
): string => {
  let value = (at - now) / 1000;
  let unit: Intl.RelativeTimeFormatUnit = "second";
  for (const [name, size] of UNITS) {
    unit = name;
    if (Math.abs(Math.round(value)) < size) break;
    value /= size;
  }
  const settings = { numeric: "auto", ...options } as const;
  const format = cached("r", locale, settings, () => new Intl.RelativeTimeFormat(locale, settings));
  return format.format(Math.round(value), unit);
};

const PLURAL = /\{(\w+), plural,((?:\s*=?\w+\s*\{(?:[^{}]|\{\w+\})*\})+)\s*\}/g;
const FORM = /(=?\w+)\s*\{((?:[^{}]|\{\w+\})*)\}/g;

/** `{name}` from `params`, numbers formatted; `{n, plural, =0 {…} one {# …} other {# …}}`, `#` being n. */
export const interpolate = (template: string, params: Params = {}, locale = getLocale()): string =>
  template
    .replaceAll(PLURAL, (_, name: string, forms: string) => {
      const count = Number(params[name]);
      const rules = cached("p", locale, {}, () => new Intl.PluralRules(locale));
      const found = new Map([...forms.matchAll(FORM)].map(([, which, text]) => [which, text]));
      const form = found.get(`=${count}`) ?? found.get(rules.select(count)) ?? found.get("other");
      return (form ?? "").replaceAll("#", `{${name}}`);
    })
    .replaceAll(/\{(\w+)\}/g, (whole, name: string) => {
      const value = params[name];
      if (value === undefined) return whole;
      return typeof value === "number" ? formatNumber(value, { locale }) : value;
    });

/** `t(key, params?, locale = getLocale())` over an extension's dictionaries. */
export const createTranslate =
  <Key extends string>(dictionaries: Readonly<Record<Locale, Readonly<Record<Key, string>>>>) =>
  (key: Key, params?: Params, locale: Locale = getLocale()): string =>
    interpolate(dictionaries[locale][key], params, locale);
