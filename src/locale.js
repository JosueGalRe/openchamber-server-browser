// The frames' language, without a framework: the browser's until the host is
// ready, then OpenChamber's, live. `redraw` runs on every change, so nothing reloads.
import { detectLocale, getLocale, onLocaleChange, setLocale } from "./i18n.ts";

export const followHostLocale = (host, redraw) => {
  setLocale(detectLocale());
  document.documentElement.lang = getLocale();
  onLocaleChange((next) => {
    document.documentElement.lang = next;
    redraw();
  });
  return host.onReady((context) => setLocale(detectLocale(context.locale)));
};

// Every request to the service carries the language it answers in.
export const withLocale = (request) => ({
  ...request,
  query: { ...request.query, locale: getLocale() },
});
