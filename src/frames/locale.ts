// Shared word for word with the maintainer's other extensions, which get any change made here too.
// The frames' language, Solid's binding of shared/i18n.ts: every read of the
// locale (`t`, the formats) goes through a signal, so whatever drew a string
// draws it again when OpenChamber's language changes, with nothing reloaded.
import type { HostClient } from "@openchamber/sdk";
import { createSignal } from "solid-js";

import { detectLocale, getLocale, onLocaleChange, setLocale, trackLocale } from "../shared/i18n.ts";

const [locale, setTracked] = createSignal(getLocale());
trackLocale(() => void locale());
onLocaleChange((next) => {
  setTracked(next);
  document.documentElement.lang = next;
});

/** The browser's language until the host is ready, then the host's, live; returns the unsubscriber. */
export const followHostLocale = (host: Pick<HostClient, "onReady">): (() => void) => {
  setLocale(detectLocale());
  document.documentElement.lang = getLocale();
  return host.onReady((context) => setLocale(detectLocale(context.locale)));
};
