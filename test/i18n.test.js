import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { afterEach, describe, test } from "vite-plus/test";
import {
  createTranslate,
  detectLocale,
  formatList,
  formatNumber,
  formatRelative,
  getLocale,
  interpolate,
  onLocaleChange,
  pickLocale,
  setLocale,
  trackLocale,
} from "../src/shared/i18n.ts";
import { en } from "../src/messages.en.ts";
import { es } from "../src/messages.es.ts";

const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
const stubNavigator = (value) =>
  Object.defineProperty(globalThis, "navigator", { value, configurable: true, writable: true });

afterEach(() => {
  setLocale("en");
  trackLocale(() => {});
  if (navigatorDescriptor) Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
  else delete globalThis.navigator;
});

describe("the locale", () => {
  test("is the tag's language when we have it, else English", () => {
    assert.equal(pickLocale("es-SV"), "es");
    assert.equal(pickLocale("EN_us"), "en");
    assert.equal(pickLocale("pt-BR"), "en");
    assert.equal(pickLocale(""), "en");
    assert.equal(pickLocale(null), "en");
  });

  test("in a frame, is the host's first, then the browser's first we have", () => {
    stubNavigator({ languages: ["fr-FR", "es-MX", "en-US"] });
    assert.equal(detectLocale("es-419"), "es");
    assert.equal(detectLocale("uk"), "en");
    assert.equal(detectLocale(), "es");
    stubNavigator({ languages: ["de", "fr"] });
    assert.equal(detectLocale(null), "en");
    stubNavigator(undefined);
    assert.equal(detectLocale(), "en");
  });

  test("tells who listens once per change, and whoever tracks every read", () => {
    const heard = [];
    let reads = 0;
    const stop = onLocaleChange((locale) => heard.push(locale));
    trackLocale(() => {
      reads += 1;
    });
    setLocale("es");
    setLocale("es");
    assert.equal(getLocale(), "es");
    stop();
    setLocale("en");
    assert.deepEqual(heard, ["es"]);
    assert.equal(reads, 1);
  });
});

describe("a string", () => {
  test("takes its values, numbers in the locale's way", () => {
    assert.equal(interpolate("{a} of {b}", { a: "1", b: 1234.5 }), "1 of 1,234.5");
    assert.equal(interpolate("{a} de {b}", { a: "1", b: 1234.5 }, "es"), "1 de 1234,5");
    assert.equal(interpolate("{missing} stays", {}), "{missing} stays");
  });

  test("picks its plural by Intl.PluralRules, exact numbers first", () => {
    const template = "{n, plural, =0 {none} one {# answer} other {{count} answers}}";
    assert.equal(interpolate(template, { n: 0 }), "none");
    assert.equal(interpolate(template, { n: 1 }), "1 answer");
    assert.equal(interpolate(template, { n: 45_700, count: "45.7K" }), "45.7K answers");
    // Spanish has a `many` for millions: without its form, `other` speaks.
    const spanish = "{n, plural, one {# respuesta} other {# respuestas}}";
    assert.equal(interpolate(spanish, { n: 1_000_000 }, "es"), "1.000.000 respuestas");
    assert.equal(interpolate(`Hay ${spanish}.`, { n: 1 }, "es"), "Hay 1 respuesta.");
  });

  test("is the locale's, now or the one asked for", () => {
    const t = createTranslate({ en: { hi: "Hi {name}" }, es: { hi: "Hola {name}" } });
    assert.equal(t("hi", { name: "Bryan" }), "Hi Bryan");
    setLocale("es");
    assert.equal(t("hi", { name: "Bryan" }), "Hola Bryan");
    assert.equal(t("hi", { name: "Bryan" }, "en"), "Hi Bryan");
  });
});

describe("Intl's formats", () => {
  test("follow the locale", () => {
    assert.equal(formatNumber(0.87, { style: "percent" }), "87%");
    assert.equal(formatNumber(0.87, { style: "percent", locale: "es" }), "87\u00a0%");
    assert.equal(formatList(["a", "b"], { type: "disjunction" }), "a or b");
    assert.equal(formatList(["a", "b"], { locale: "es" }), "a y b");
  });

  test("say how long ago in the largest unit that fits", () => {
    const now = Date.UTC(2026, 11, 9, 12);
    assert.equal(formatRelative(now - 5 * 60_000, { now }), "5 minutes ago");
    assert.equal(formatRelative(now - 5 * 60_000, { now, locale: "es" }), "hace 5 minutos");
    assert.equal(formatRelative(now - 59_700, { now }), "1 minute ago");
    assert.equal(formatRelative(now - 26 * 3_600_000, { now, locale: "es" }), "ayer");
    assert.equal(formatRelative(now + 2 * 3_600_000, { now }), "in 2 hours");
  });
});

describe("the dictionaries", () => {
  // A plural form's opening brace is not a value's.
  const placeholders = (text) =>
    [
      ...text
        .replaceAll(/(?:\b(?:zero|one|two|few|many|other)|=\d+)\s*\{/g, "(")
        .matchAll(/\{(\w+)(?:\}|, plural,)|#/g),
    ]
      .map(([found, name]) => name ?? found)
      .toSorted((left, right) => left.localeCompare(right));

  test("have the same keys, with the same values to take", () => {
    assert.deepEqual(Object.keys(es).toSorted(), Object.keys(en).toSorted());
    for (const [key, text] of Object.entries(en))
      assert.deepEqual([key, placeholders(es[key])], [key, placeholders(text)]);
  });

  test("parse their plurals", () => {
    for (const dictionary of [en, es]) {
      const locale = dictionary === en ? "en" : "es";
      for (const text of Object.values(dictionary)) {
        for (const n of [0, 1, 2, 5_000_000]) {
          assert.doesNotMatch(interpolate(text, { n, errors: n, warnings: n }, locale), /plural,/);
        }
      }
    }
  });

  // The sources are JavaScript, which no type check reads: a key they name that
  // the dictionaries lack would throw where it is drawn.
  test("have every key the sources name", async () => {
    const namespaces = [...new Set(Object.keys(en).map((key) => key.split(".")[0]))].join("|");
    const named = new RegExp(`["']((?:${namespaces})\\.[\\w.]+)["']`, "g");
    const directory = new URL("../src/", import.meta.url);
    const missing = [];
    let found = 0;
    for (const file of (await readdir(directory)).filter((name) => name.endsWith(".js"))) {
      for (const [, key] of (await readFile(new URL(file, directory), "utf8")).matchAll(named)) {
        found += 1;
        if (!Object.hasOwn(en, key)) missing.push(`${file}: ${key}`);
      }
    }
    assert.deepEqual(missing, []);
    assert.ok(found > 40, `found ${found} keys`);
  });
});
