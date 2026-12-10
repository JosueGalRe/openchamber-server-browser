// `t` over this extension's dictionaries: `t("dock.newTab")`, `t("section.tabs", { n: 2 })`.
import { createTranslate } from "./shared/i18n.ts";
import { en } from "./messages.en.ts";
import { es } from "./messages.es.ts";

export type Key = keyof typeof en;

export const t = createTranslate<Key>({ en, es });
