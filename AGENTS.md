# Agent instructions

How to build, test and release: `docs/development.md`. `pnpm ready` is the gate for every change.

## Shared with the maintainer's other extensions

The stack's versions and the files whose first line says they are shared with the maintainer's other extensions (`src/shared/i18n.ts`, `src/frames/locale.ts`, `src/frames/sdk-kit.ts`, `scripts/vite-base.ts`, `tsconfig.base.json`, `pnpm-workspace.yaml`, `.vite-hooks/`, `.claude/.gitignore`) come from a common base outside this repository, which the maintainer syncs into each extension; `extension-base.json` says which of its files this repository takes, and where. Nothing here needs that base: change those files like any other, keeping the change right for every extension, since the maintainer carries it over to the others.

`pnpm install` links Solid's agent skills into `.claude/skills/`, where OpenCode and Claude Code find them: load `solid-2.0` before Solid work. The folder is pnpm's and stays out of git.

## Frames

- The dock (`src/frames/dock.tsx`) and the Browser inspector page (`src/frames/inspector.tsx`) are Solid 2, bundled into `panel/main.js` and `panel/inspector.js`. Their styles are in `panel/index.html` and `panel/inspector.html`, keyed to the classes and ARIA the components draw.
- Solid 2 is not Solid 1: read `node_modules/solid-js/CHEATSHEET.md` first. No signal written in a component body or a computation; props are read as `props.x`; ARIA booleans are the strings `"true"`/`"false"`.
- The host calls a listener at once, as it subscribes, with its last snapshot (`onReady`, `onSession`, `onDirectory` and every other `on…`). Subscribed in a component's body, the listener writes a signal while the component mounts, which Solid 2's development build throws on. Subscribe inside `onSettled` and unsubscribe in its cleanup, as `dock.tsx` and `inspector.tsx` do; a frame's entry (`dock-main.tsx`, `inspector-main.tsx`) may subscribe before it renders, since nothing is mounting yet.
- `flush()` throws inside `onSettled`: a listener that flushes subscribes from a `queueMicrotask` there.
- The production build says nothing about either: check with Solid's development build, which the `ui` tests (`src/**/*.test.tsx`, in happy-dom) run against.
- Frames run in `sandbox="allow-scripts"`, without `allow-forms`: no `type="submit"`; a button's `onClick` and Enter handled by hand.
- A field the user types in is not bound as a value, which a poll would write over: an effect sets it when what it shows changes.
- With the rail along the bottom the dock is short and the host does not say so: only CSS on the frame's own size. `(max-height: 480px)` and `(min-width: 720px)` are the cuts the other extensions use too: keep them.

## Language

- `src/shared/i18n.ts` is shared word for word with the maintainer's other extensions (`i18n v1` in its header; see above): this extension's words stay out of it.
- Words go in `src/messages.en.ts` (the source, `as const`) and `src/messages.es.ts` (typed after it): a key missing from either fails the type check and `test/i18n.test.js`, which also fails on a key the service's JavaScript names that the dictionaries lack. Plurals and values in the ICU-like form `t` reads: `{n, plural, one {# tab} other {# tabs}}`.
- A frame calls `followHostLocale(host)` (`src/frames/locale.ts`) before it draws: the host's `ready` says the language and comes again when it changes, so everything drawn redraws with no reload. Every request to the service goes through `withLocale` (`src/frames/service.ts`), which adds `query.locale`.
- `t` and the formats read a signal: call them in JSX, a memo or an effect's compute, never in a component body, a `<For>`/`<Show>` callback's body or an effect's callback (Solid's dev build warns `STRICT_READ_UNTRACKED`, and the words never change). `src/frames/frames.test.tsx` switches the language live in both frames and fails on any such warning.
- The service speaks the request's language (`query.locale`, English without one), never the machine's: the dock's errors and state, the inspector's errors, the Work Status section (OpenChamber sends its `locale`), and the page menu, in the language of the viewer that last reported its theme. An error the user may read is a `PhraseError` (`src/phrase.js`): its message is English, and `say(locale)` puts it in the request's language.
- Stays English: whatever an agent reads (the `browser.*` answers and errors, the handback wait and its wake, `openchamber_web` in the hints), the manifest in `package.json`, logs, other programs' errors (Chrome's, as it said them), IDs and file names.
- Numbers, dates and lists through `formatNumber`, `formatDate`, `formatRelative`, `formatList`, never by hand. Pixel sizes go without a thousands separator (`useGrouping: false`), as DevTools writes them.
