# Agent instructions

How to build, test and release: `docs/development.md`.

## Language

- `src/i18n.ts` is the same file, word for word, in all of Bryan's extensions (`i18n v1` in its header): change it in all of them or in none, and keep this extension's words out of it.
- Words go in `src/messages.en.ts` (the source, `as const`) and `src/messages.es.ts` (typed after it): a key missing from either fails `bun run typecheck` and `test/i18n.test.js`, which also fails on a key the JavaScript sources name that the dictionaries lack. Plurals and values in the ICU-like form `t` reads: `{n, plural, one {# tab} other {# tabs}}`.
- A frame calls `followHostLocale(host, redraw)` (`src/locale.js`) before it draws: the host's `ready` says the language and comes again when it changes. Labels set once go through the frame's `translated`/`titled`, so the redraw sets them again with `render()`; nothing reloads. Every request to the service goes through `withLocale`, which adds `query.locale`.
- The service speaks the request's language (`query.locale`, English without one), never the machine's: the dock's errors and state, the inspector's errors, the Work Status section (OpenChamber sends its `locale`), and the page menu, in the language of the viewer that last reported its theme. An error the user may read is a `PhraseError` (`src/phrase.js`): its message is English, and `say(locale)` puts it in the request's language.
- Stays English: whatever an agent reads (the `browser.*` answers and errors, the handback wait and its wake, `openchamber_web` in the hints), the manifest in `package.json`, logs, other programs' errors (Chrome's, as it said them), IDs and file names.
- Numbers, dates and lists through `formatNumber`, `formatDate`, `formatRelative`, `formatList`, never by hand. Pixel sizes go without a thousands separator (`useGrouping: false`), as DevTools writes them.
