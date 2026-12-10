# Development

## Setup

Development uses Node.js 22 or newer and pnpm, with [Vite+](https://viteplus.dev) (`vp`) for formatting, linting, type checking, bundling and tests. Chrome or Chromium 109 or newer must be installed for the real-browser tests. To try changes in OpenChamber, install this repository's absolute path through the extension settings: a folder installation restarts the service when its bundle changes.

```sh
pnpm install --frozen-lockfile
pnpm ready
pnpm package
```

| Command          | What it does                                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm ready`     | The gate for every change: `vp check` (format, lint, type check; a warning fails), the build, the service bundle's syntax, OpenChamber's package check, and the tests.   |
| `vp check --fix` | Formats and applies lint fixes.                                                                                                                                          |
| `vp build`       | Bundles `src/` into `service/main.js`, and the Solid frames in `src/frames/` into `panel/main.js` and `panel/inspector.js`.                                              |
| `vp test`        | Runs the suite: the service in Node, the frames in happy-dom. Chrome-dependent tests report a skip when Chrome is unavailable, and the listener test runs only on Linux. |
| `pnpm package`   | Builds and writes the installable package to `artifacts/openchamber-server-browser-<version>.zip`.                                                                       |

The bundles are committed, because Git installations use them as they are. Rebuild them after changing source files. A clean build must reproduce the committed bundles byte for byte.

The stack's versions and the files whose first line says they are shared with the maintainer's other extensions come from a common base outside this repository, which the maintainer syncs into each extension; `extension-base.json` lists what this repository takes from it. Nothing here needs that base: edit those files like any other.

## Layout

| Path                                                                                | Contents                                                                                         |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `src/main.js`                                                                       | Service entry: configuration, manager, HTTP server                                               |
| `src/service.js`                                                                    | HTTP routes: browser provider, dock, surface, inspector                                          |
| `src/browser-manager.js`                                                            | Scopes, the visible selection, control, view fencing                                             |
| `src/browser-runtime.js`                                                            | One scope's Chrome: tabs, viewports, pixel ratio, commands                                       |
| `src/surface.js`                                                                    | Screencast frames and viewer input                                                               |
| `src/browser-actions.js`                                                            | The agent's `browser.*` actions                                                                  |
| `src/iframes.js`                                                                    | The page's frames, cross-site ones too, for the agent's actions                                  |
| `src/chrome-process.js`                                                             | Launching Chrome: executable, profile, User-Agent                                                |
| `src/project-profiles.js`                                                           | With `projectProfiles` on, one Chrome per project on a kept profile                              |
| `src/context-menu.js`                                                               | The viewer menu drawn inside pages                                                               |
| `src/devtools.js`                                                                   | The DevTools relay and frontend target                                                           |
| `src/devtools-policy.js`                                                            | What DevTools may send and receive                                                               |
| `src/policy-proxy.js`, `src/config.js`, `src/dev-servers.js`                        | Egress policy, configuration, development-server discovery                                       |
| `src/frames/dock.tsx`                                                               | The dock (`panel/index.html`)                                                                    |
| `src/frames/inspector.tsx`, `src/inspector.js`                                      | The Browser inspector page and its capture                                                       |
| `src/status-section.js`                                                             | The Work Status section: its rows, Chrome's memory, and Close                                    |
| `src/session-marks.js`                                                              | The sidebar mark on each chat with a browser                                                     |
| `src/handback-wait.js`                                                              | The `server-browser/handback` wait                                                               |
| `src/basic-auth.js`                                                                 | HTTP authentication: `basicAuth` credentials, the hand-over's one-time addresses, `basic-auth`   |
| `src/shared/i18n.ts`, `src/messages.en.ts`, `src/messages.es.ts`, `src/messages.ts` | English and Spanish: the shared i18n core, the dictionaries, and `t`                             |
| `src/frames/locale.ts`, `src/phrase.js`                                             | The frames' language, following OpenChamber's; errors the service says in the request's language |

## Validation

The automated suite runs real Chrome where it can.

| Covers                           | Checks                                                                                                                                                                                                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The service                      | Authentication and protocol validation, private-address policy, origin grants and discovery, and cancellation.                                                                                                                                                                                                 |
| Browser actions and shared input | Every action and shared input against real pages: keyboard layouts, dragging, multi-click selection, trusted and covered clicks, page dialogs, copying, the viewer menu, tabs and popups, loading state, viewports at the viewer's pixel ratio, and crash recovery.                                            |
| Scopes and guards                | Temporary-profile cleanup, scope isolation, fail-closed unknown context, stale-frame and generation guards, and the scope bound.                                                                                                                                                                               |
| Project profiles                 | Sign-ins kept for a project's next chats, its worktrees, and a restart, but not for other projects or with the option off; Forget, and a chat that joins during one; the egress policy, each chat's tabs, and DevTools in a shared Chrome; closing a Chrome left running on a profile, at launch and at start. |
| Inspection                       | The inspector, and DevTools through their relay and policy.                                                                                                                                                                                                                                                    |

Each [release](https://github.com/JosueGalRe/openchamber-server-browser/releases) records the automated and manual checks behind it. Those include the hosts, platforms, and Chrome versions used, and what was not run.

**Runs so far:**

- Linux and macOS web hosts.
- The macOS desktop app.
- The OpenChamber Android app on a Pixel 9 Pro XL, and the mobile web UI with touch emulation.

**Never run:**

- Windows, Safari and Firefox as hosts, private relay, iOS, and tablets.

No cross-platform or long-running stability claim is made.

For manual checks, use an isolated OpenChamber host with its own data directory, rather than a host you use day to day. From an OpenChamber checkout, after `bun run build:web`, run `HOME=<dir> OPENCHAMBER_DATA_DIR=<dir>/data node packages/web/bin/cli.js serve --port <port> --foreground` in `packages/web`, then install the ZIP with `curl --data-binary @<zip> -H 'content-type: application/octet-stream' 'http://127.0.0.1:<port>/api/guests/upload?replace=true'`.

- Replacing the package asks for approval again and removes `config.json`.
- Disabling the extension sets the browser provider back to the built-in browser.

**Every request must answer within OpenChamber's timeout,** which is 20 seconds, and less for the picture's requests. On a timeout OpenChamber marks the service failed and starts a new one, which closes every browser. A page with an open dialog runs no script and takes no new size, so a request that waits on it must return or fail first.

## Releases

Releases are experimental pre-releases.

1. **Feature commits**, each with its rebuilt bundles and a green suite.
2. **Docs update.**
3. A commit that bumps `package.json` to the new version.
4. **Tag.** A signed annotated tag `vX.Y.Z` with the message "Server Browser X.Y.Z experimental release".
5. **GitHub pre-release.** Its notes cover what changed, how to update, known limitations, and validation. It has the ZIP from `pnpm package` attached, with its SHA-256 in the notes.

Git installations offer the update once `package.json` on the default branch has a newer version.
