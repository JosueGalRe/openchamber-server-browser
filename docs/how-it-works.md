# How it works

The details behind the [README](../README.md): what agents can do, how browsers are scoped, and what each part of the panel does.

## One browser, shared

The extension provides OpenChamber's browser provider and a shared surface. Its service starts on the first browser action, even with no panel open. Opening the panel alone does not start a browser. Each browser belongs to a project/chat pair: the dock offers **Open for this chat** for the chat you are viewing, and otherwise the chat's first agent action starts it.

OpenChamber owns the control handoff. Your first click, key, wheel, or paste in the picture takes control and also reaches the page. While you hold control, OpenChamber refuses the agent's browser actions; **Hand back to agent** releases it. The "Click or type to take control" line and that button belong to OpenChamber's panel, not to this extension.

**Waiting for you.** From OpenChamber 2.7.1, an agent that needs you for a step only you can do, like a sign-in or a captcha, can start the `server-browser/handback` wait with the `openchamber` tool's `wait.start`, ask you, and end its turn. OpenChamber wakes the chat with one message once you hand its browser back, or once that browser closes or the service restarts. Agents find the wait through `wait.list`.

OpenCode 2 also gives agents its own `browser.*` tools, such as `browser.tabs.open`, for its desktop app. Those calls never reach this extension and fail with `browser.disconnected` on a web host.

## Agent actions

The provider implements `browser.open`, `snapshot`, `click`, `type`, `select`, `scroll`, `back`, `forward`, `inspect`, `capture`, `resize`, and `close`.

- **Tabs.** `browser.snapshot` lists the chat's tabs with ids, and every action accepts a `tabId` from that list. Without one, an action uses:
  1. the tab the agent last used;
  2. otherwise the newest tab it opened, if that one closed;
  3. otherwise the tab selected in the dock.

  An id this browser did not issue is refused rather than applied to another tab.

- **Opening a tab.** `browser.open` without a `tabId` opens a background tab, unless the visible tab is still blank, and returns that tab's id.
- **Closing a tab.** `browser.close` closes a tab the agent opened, its most recent one without a `tabId`, and refuses tabs the viewer or a page opened.
- **Settling.** `browser.open` reports `settled: true` only once the page has loaded and then gone quiet: no new resource and no DOM tree or text change for 500 ms, waiting at most 5 seconds. `browser.capture` waits the same way for at most 3 seconds.
- **Naming an element.** Each element `browser.snapshot` lists has a selector that matches that element and no other on the page. `browser.click`, `browser.type`, and `browser.select` act on the one element their selector matches: they fail without acting when it matches none or several, and their result gives back the selector they were given. This browser hands out no refs, which OpenChamber's tool offers from its built-in browser, so an action given a ref fails, and so does a click with neither a selector nor a label.
- **Clicking.** `browser.click` presses and releases the mouse where the element shows, like a user, so pages that ignore script clicks respond and popups open. It scrolls the element into view at once, also on a page that scrolls smoothly, waits up to ten frames for the element to stop moving, and fails without clicking when the element is not visible, when something covers it (naming what does, such as a cookie banner), or when it is a native select, which `browser.select` handles. For an element in a frame, it waits the same way for the frame to stop moving on its page, and every frame around it on theirs, and also fails when something on the page, or in a frame between, covers that frame where the element shows, naming what does by a selector in the document that holds it.
- **Page dialogs.** Headless Chrome draws no alert, confirm, or prompt, and the page stops until one is answered. During an agent action, alerts are accepted and confirms and prompts dismissed, and the action's result lists them under `dialogs` with their text and answer. One that opens otherwise, as from your click, waits in the dock with its text and OK and Cancel, and a field for a prompt; an agent action dismisses it if it is still open. Until you answer, the page takes no clicks or keys and keeps its size, taking a new one once answered, and the native-select mode and the Browser inspector refuse with a note to answer first; navigating or reloading closes the dialog, as in Chrome. Leaving a page always goes ahead.
- **Frames.** The agent can work inside the page's iframes, cross-site ones too, which Chrome runs in processes of their own.
  - **Listing.** `browser.snapshot` lists each frame with something to read or use under `frames`, at most 12, as one short entry: its selector such as `frame:EA135613`, its URL, and how many elements and characters of text it has. It leaves empty frames out, and reads no frame's content.
  - **Reading.** `browser.snapshot` with a frame's selector reads that frame alone, like a page.
  - **Selectors.** An element in a frame has a selector like `frame:EA135613 >> #user`. Click, type, select, scroll, and inspect run it in that frame. A click in a frame is real input too, at the element's place on the page, and fails when something covers the frame there, as under **Clicking**.
  - **Labels.** `browser.click` with a `text` the page lacks clicks it in a frame only when exactly one frame has it, and otherwise names the frames that do.
  - **Bounds.** An element's bounds are relative to its frame.
  - **Isolation.** Scripts run in an isolated world of each frame, so the frame's own scripts cannot see or change them.
- **Native selects.** `browser.snapshot` lists each native select's options, up to 32, and a `selector` scopes its text as well as its elements. `browser.select` picks one option of a native single-value select by exact label or value. It refuses ambiguous, disabled, multiple, and custom controls without changing the page.
- **Captures** are one pixel per CSS pixel of the viewport, whatever pixel ratio the panel draws at.
- **Background tabs.** Acting on a background tab does not change what the viewer sees.
- **Time limits.** OpenChamber replaces a service that misses an action's time limit, and every chat's browser would go with it. So an action the page does not finish in time fails a little earlier instead, after 18 seconds, or 43 for `browser.open`, with "The page did not respond in time".

## Scopes and lifetime

Each authoritative `{ directory, sessionId }` pair gets its own Chrome process and temporary profile, with its own cookies, storage, form state, and history, unless [project profiles](#project-profiles) are on. Calls missing either field fail closed instead of reusing another chat's browser.

- **At most four scopes,** or `maxScopes` from [Configuration](configuration.md). At the limit, the scope unused for longest makes room once it has been idle for a minute. If every scope was active in the last minute, the new chat's action fails with an explanation.
- **Idle expiry.** A scope closes after five minutes without agent actions, dock commands, input, or a viewer showing it, or after `idleMinutes` from [Configuration](configuration.md). That removes its profile and sign-ins.
- **Archived and deleted chats.** Archiving or deleting a chat closes its browser at once. OpenChamber sends only those two events, with no chat content.
- **Crashes.** If Chrome exits unexpectedly, the dock says so and the chat's next action starts a new browser.
- **Stopping.** Stopping or restarting the service stops every Chrome first and then removes its profiles, within the five seconds OpenChamber waits before killing the service. OpenChamber stops an unattended browser provider after ten minutes without actions; an open panel keeps it running.
- **Windows.** There OpenChamber's stop ends the service at once, before it can remove the profiles. Chrome exits with it, and the next start of the service removes the profiles left behind: each one older than a minute that no running Chrome holds. A younger one stays, since another service instance may have just created it.
- **Nothing persists.** There is no session restore or persistent profile. State survives a live handoff, not idle expiry or a restart. [Project profiles](#project-profiles), off by default, change that.

The first scope becomes visible automatically, and when the visible scope closes, expires, or crashes, the one used most recently takes its place. After that, the dock follows the chat you open in OpenChamber when that chat has a browser, and its session picker, shown once there are two or more, picks any live scope. Agent work in another chat continues in that chat's browser without moving the viewer.

### Project profiles

With `projectProfiles` on ([Configuration](configuration.md#keeping-sign-ins-per-project)), a project's chats share one Chrome on a profile kept on disk, so a sign-in made in one chat is there in the project's next chats and after a restart. [Security](security.md#project-profiles) lists what that shares.

- **Tabs stay per chat.** A chat's browser holds the tabs it opened and the pages those tabs open. Cookies, site storage, and sign-ins belong to the project. A page opened by no tab, as an extension or a site's service worker can open one, belongs to no chat and stays until Chrome stops, and so does a tab a chat could not close because its connection to Chrome had dropped.
- **Worktrees.** A Git worktree's chats share its main checkout's profile.
- **Lifetime.** Idle expiry, Close, archiving, or deleting a chat closes that chat's tabs. Chrome stops with the project's last chat, after writing its profile, and the next chat starts it again on the same profile. The limit of four still counts chats.
- **Session cookies** come back when Chrome starts again, as in a browser that restores its last session. Its tabs do not.
- **Crashes** end the browser of every chat in the project.
- **Stopping** the service lets each project's Chrome exit normally, so it writes its cookies first. On Windows, where OpenChamber's stop ends the service and Chrome at once, cookies from the last 30 seconds or so can be lost.
- **DevTools** cannot record a performance trace, since a trace would cover the other chats' tabs.

## The panel

The dock above the picture holds:

- a session picker and **Open for this chat**;
- page tabs;
- the address field, back, forward, and reload or stop;
- the console problem count;
- the DevTools button;
- a viewport picker with rotation and mobile emulation;
- the native-select mode;
- on touch screens, a keyboard button for typing into the page.

**Narrow panels and phones.** In a panel narrower than 560 px, the address gets a line of its own and the viewport, DevTools, and native-select controls move under it. In one 720 px or wider, like the panel along the bottom of the window, the page tabs share the address's row, so the picture keeps the height. Under a touch pointer the controls grow to touch size, and the address keeps 16 px text so iOS does not zoom in. The dock asks OpenChamber for the height its rows take, plus the error list while it is open.

**Typing from a phone.** The picture cannot open a phone's keyboard, so under a touch pointer the dock has a keyboard button. Once you hold control (the tap on the page's field takes it), the button opens the keyboard on a hidden field of the dock and types into the page what you type there: text as text, the keyboard's deletions and autocorrections as Backspaces, and line breaks as Enter. It is refused for any other viewer, and handing control back closes it.

**Fields on a phone.** The address and the custom size fields are text fields with the URL and number keyboards, because Chrome on Android ignores `enterkeyhint` on URL and number fields and offers Next instead of Go. The click or tap that focuses the address selects it, as in a browser.

From OpenChamber 2.7.1 the phone shows the panel, with the picture, as a workspace tab, and the Browser inspector under **More** in the sessions list. The manifest opts both in with `panel.mobile` and `page.mobile`; older hosts ignore the keys.

**Who can use the dock.** The viewer holding control can use the dock while other viewers' docks wait.

**Stale input is refused.** Every dock command and input batch carries the frame it was made on. One made on a picture of an earlier view (another scope, tab, or DevTools state) is refused instead of landing in the new one.

**Typed addresses.** An address typed without a scheme opens over HTTP when it is an IP address or `localhost`, and over HTTPS otherwise.

- **Tabs and popups.** Links that open a new tab, and `window.open` popups, become page tabs.
  - You can open, switch, and close them; closing a popup returns to the tab that opened it.
  - Titles, loading state, and history update live, and **Stop** interrupts a slow load.
  - Every tab the extension opens gets its own Chrome window, so a background tab keeps painting and the agent can capture it. A tab a page opens from a link shares its opener's window, as in Chrome.
- **Sizes and sharpness.** Pages are sized in CSS pixels and drawn at your display's pixel ratio, rounded to a whole number from 1 to 3 (Chrome takes no other), so text stays sharp on high-density displays without changing the page's layout.
  - **Fit panel** follows the panel, but lays pages out at least 480 px tall: a shorter panel, like one along the bottom of the window, letterboxes them.
  - A preset (mobile, tablet, desktop), a custom size, rotation, or mobile emulation fixes the size until someone picks another, and OpenChamber letterboxes it.
  - The picker says when the agent chose the current size.
  - Drawing at the display's ratio needs a Chrome that can emulate its headless screen (`Emulation.updateScreen`); an older one stays at 1x. Pages then see your `devicePixelRatio`, while their `screen` size and layout stay the same.
- **Keyboard and pointer.**
  - Text entry works with Enter, editing and navigation keys, select-all, and AltGr/Option characters.
  - Pages see the `keyCode` your browser computed for your layout.
  - Dragging selects text and moves sliders.
  - Double and triple clicks select a word and a line; the service counts quick presses itself because hosts send no click count.
- **Clipboard.** Ctrl/Cmd+C copies the page selection, including inside open shadow roots and same-origin frames, but never a password field. Pasting types the pasted text.
- **Context menu.** A right click the page does not handle opens a viewer menu drawn inside the page, with Back, Forward, Reload, and Copy. Copy puts the selection on your clipboard. Where OpenChamber cannot write the clipboard (its window must have focus, and some browsers also want a recent click), a notification offers a Copy button instead.

## Chrome DevTools

The `</>` button opens Chrome's own DevTools for the visible tab in place of the picture; pressing it again shows the page.

- **Frontend.** It is the one bundled with the Chrome running the page, so it always matches its protocol. That needs a full Chrome or Chromium build rather than `chrome-headless-shell`.
- **Screencast pane.** DevTools show a live screencast of the page beside their panels, where the element picker and highlights appear and where you can click and type into the page. Hide that pane with DevTools' screencast toggle when the panel is narrow.
- **Look.** DevTools follow OpenChamber's light or dark theme and render at your display's pixel ratio. They draw their own context menus, because headless Chrome shows no native ones.
- **Copying.** What they copy (Copy element, Copy as cURL, a selected node with Cmd/Ctrl+C) goes to your clipboard like the page menu's Copy.
- **One tab at a time.** DevTools inspect one tab at a time and close when another tab comes forward or theirs closes. Closing them, like closing Chrome's, drops their console and network history.
- **No device mode.** The dock's viewport picker owns the page's size.

[Security](security.md) describes how DevTools reach the page.

## Browser inspector and page problems

**Browser inspector**, under **Extension pages** in OpenChamber's sidebar, captures the visible tab's console messages and network requests while it is open:

- up to 300 console rows, 200 requests, and 2 MiB;
- request details, and bodies up to 8,000 characters on demand;
- `[REDACTED]` in place of query parameters, headers, and JSON or form fields with credential-like names;
- a prompt that runs JavaScript in the page.

The dock's error and warning count opens a list of the visible tab's latest 50 errors and warnings under the address bar, growing the dock while it is open. The count and list start over when the page loads a new document.

## Work Status

A chat's **Work Status** panel has a Server Browser section. OpenChamber draws it from what the service reports every five seconds:

- **Chrome**: the memory of every server browser, across all projects, with a chart of the last half hour.
- **One line per browser in the project**:
  - the visible tab's title;
  - a dot: amber while the agent works, the accent color while you hold control, green when idle;
  - the page's error or warning count;
  - its memory, when there is more than one browser and it has a Chrome of its own;
  - a tooltip with the address, tab count, and chat.
- **Close**: stops that browser after a second, confirming click, even in the middle of an agent action, which then fails. Its tabs, cookies, and sign-ins go with it. With project profiles on, it closes the chat's tabs, and the cookies and sign-ins stay with the project.
- **Kept sign-ins**: with project profiles on, a line for the project's kept profile. Its **Forget** closes the project's browsers and deletes the profile after a second, confirming click.

How it behaves:

- **Project, not chat.** OpenChamber tells the section which project the chat is in, not which chat, so the section lists every browser in the project.
- **Memory.** Resident sizes would count the Chromium code that all of Chrome's processes share once per process, about three times the real figure.
  - On macOS the service reads the physical footprint Activity Monitor shows, with `top`. That costs about half a second of CPU, so it samples every 30 seconds, and again when a browser opens or closes.
  - On Linux it reads each process's proportional size from `/proc`, which needs kernel 4.14 or newer.
  - On Windows it reads each process's private bytes, the commit size Task Manager shows, with one `Win32_Process` query through `powershell`. That also takes about half a second.
  - Elsewhere the Chrome line is left out.
- **Lifetimes.** Reading the section never keeps a browser alive: browsers still close after five minutes unused, or after `idleMinutes`. A read does start the service process when it is not running, without starting Chrome, and that process stays up while Work Status is on screen.

## Sidebar marks

From OpenChamber 2.7.1, every chat with a server browser shows a computer icon on its row in the sidebar, "A browser is open for this chat". Clicking it opens that chat and the panel, which brings its browser into view.

- **Lifetime.** The service sets the mark when the chat's browser starts and clears it when the browser closes, expires, or crashes. OpenChamber drops every mark when the service stops, and the browsers stop with it.
- **Approval.** Marks are a capability of their own, "Show marks in the sidebar". So is the handback wait, listed under waking sessions, and the dialog lists the archived and deleted chat events under the service. OpenChamber turns off an extension whose new version asks for a capability until it is approved again, so after updating to the version that adds them, approve it in Settings → Extensions before the agent can use the browser.
- **Where.** VS Code and the phone show no marks. OpenChamber 2.7.0 ignores the manifest key and refuses the service's first call, after which the service stops asking.

## Native select menus

Chrome draws a native `<select>` popup outside the page, where the panel cannot show it. After handing control back, the last toolbar button, "Show native select menus in the shared browser", applies Chromium's `appearance: base-select` for the selected scope, so single-choice selects open inside the page.

- **Lifetime.** It is off by default and does not persist across a service restart.
- **Turning it off** removes only the extension's inspector styles, without reloading the page or clearing form state. Using inspector styles also means page CSP does not need to be bypassed.
- **What it covers.** Only `<select>` without `multiple`, and with no `size` or `size="1"`. Not custom menus such as Radix components.
- **Requirements.** A Chrome that supports `appearance: base-select`. It does not reach shadow roots or out-of-process frames.
- **Side effects.** It can change a site's select rendering: one Bootstrap control grew taller and showed two arrows. That is why the extension never turns it on by itself.
