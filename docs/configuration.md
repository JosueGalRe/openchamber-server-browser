# Configuration

Configuration lives in `config.json` in the extension's installed folder. When the shared browser blocks an address, the page it shows gives that file's exact path. Copy `config.example.json` to start.

- **Restart after editing.** Changes apply when the extension restarts.
- **Back it up.** The file is excluded from Git and from the package, so keep a copy before reinstalling or updating.
- **Folder installs.** For a folder installation, clone this repository, configure it, and install its absolute path through OpenChamber's extension settings.

## Local development servers

Private and loopback destinations are blocked unless you allow them. List the exact origins you need:

```json
{
  "allowedOrigins": ["http://127.0.0.1:3000", "http://localhost:3000"]
}
```

Origin grants work as follows:

- They distinguish HTTP from HTTPS and include WebSocket traffic on the same host and port.
- They match the host name in the address, not what it resolves to. A domain that resolves or rebinds to a granted address cannot reach it, and an alias such as `myapp.test` needs its own entry.
- `localhost` also uses the grants for `127.0.0.1` and `[::1]`, because the service resolves it itself.
- A page that loads assets from, or calls, another private origin needs that origin allowed too.

`localhost` means the machine running the extension, so an SSH-forwarded port must be reachable there.

## Private networks

For several machines or many ports, list a private IPv4 block in `allowedNetworks` with the ports it may use:

```json
{
  "allowedNetworks": [{ "cidr": "192.168.1.0/24", "ports": [3000, "5173-5199", 8080] }]
}
```

- Ports are required, and a `"first-last"` string covers a range.
- A block applies to HTTP, HTTPS, and WebSocket traffic.
- A block must be private or loopback, and no broader than /8.

A block matches the address a name resolves to. So it also allows any domain that resolves into it on a listed port, including one a page rebinds there. Keep blocks and port lists narrow, and list loopback servers in `allowedOrigins` rather than as a loopback block.

## Private domains

For an internal domain with many hosts, such as a company's intranet behind a VPN, list the domain in `allowedDomains` with the ports it may use:

```json
{
  "allowedDomains": [{ "domain": "corp.example", "ports": [443, "8000-8099", "50000-50099"] }]
}
```

- A domain covers itself and every name under it: `corp.example` covers `sap.dev.corp.example`, not `notcorp.example`. A Unicode domain such as `bücher.example` may be written as it reads or in its `xn--` form.
- It matches the name the page asked for, like `allowedOrigins`, so a name outside the domain that resolves to the same address stays blocked.
- Ports are required, and `"1-65535"` allows every port. It applies to HTTP, HTTPS, and WebSocket traffic.
- It never grants a loopback address. List loopback servers in `allowedOrigins`.
- Anyone who can add a DNS name under the domain can point it at any private address on the listed ports. That includes the machine running OpenChamber itself, through its own network address or a Docker bridge such as `172.17.0.1`, which reach any of its services listening on every interface. List only domains whose DNS you trust.

## Discovering development servers

To reach development servers without listing them, set `"discoverDevServers": true`. The service then allows loopback ports with a live listener, over IPv4 and IPv6. It checks again at most every three seconds, so a server that stops loses access.

- **Platforms.** Discovery needs Linux, which uses `lsof` when installed and `/proc` otherwise, or macOS with `lsof`. On other systems it allows nothing.
- **Names.** `localhost` uses whichever loopback family the server listens on. Discovery grants only `127.0.0.1`, `[::1]`, and `localhost`, so another name that resolves to loopback stays blocked.
- **Never granted.** Ports held by OpenChamber itself, by its other child processes such as OpenCode and other extension services, or by this extension and its Chrome. Discovery allows nothing when it cannot tell which process owns a port.
- **Always skipped.** SSH, DNS, SMB, printing, common database ports, and the Node.js inspector port.
- **Everything else becomes reachable.** Every other loopback listener on the machine can be reached from pages in the shared browser, including databases on other ports, a second OpenChamber or OpenCode, and other browsers' debugging ports. Keep discovery off where that matters.

## Addresses that stay blocked

Link-local, cloud metadata, CGNAT, IPv6 transition, and reserved ranges stay blocked even when listed.

A blocked plain-HTTP address opens a page that:

- names the origin;
- gives the path of `config.json` and the entry to add;
- for a loopback address, says whether discovery is off or found no eligible server.

HTTPS navigations to a blocked address end in Chrome's own `ERR_TUNNEL_CONNECTION_FAILED`.

## Browser lifetime and count

A chat's browser closes after five minutes unused, and at most four chats have one at a time. To keep sign-ins longer, or to allow more chats, set:

```json
{
  "idleMinutes": 60,
  "maxScopes": 6
}
```

- `idleMinutes` is a whole number from 1 to 1440. OpenChamber stops an unattended browser provider after ten minutes without actions, which closes every browser, so a value above 10 holds only while a panel is open or the agent keeps acting. Closing a browser still removes its profile, cookies, and sign-ins.
- `maxScopes` is a whole number from 1 to 16. Each browser is a Chrome process of its own, so each one adds Chrome's memory.

## HTTP authentication

Headless Chrome shows no sign-in dialog, so a site that asks for HTTP authentication (Basic, Digest, NTLM) shows only its refusal page. The service answers the challenge itself when it has a username and password for the site's origin. It gets them in two ways, and both are off until `config.json` turns one on: only then does each tab pause its page loads to catch a challenge.

**From `config.json`**, for a site the browser should always sign in to:

```json
{
  "basicAuth": [
    {
      "origin": "https://intranet.example:8443",
      "username": "ada",
      "passwordFile": "/home/ada/.secrets/intranet"
    }
  ]
}
```

- `origin` is an http(s) origin without a path. `passwordFile` is an absolute path. The service reads the file at each challenge, so a changed password needs no restart. One trailing line break is dropped.
- OpenChamber starts the service without the host's environment variables, so a password comes from a file, not from a variable.

**From the user, through the agent**, with `"basicAuthHandover": true`. When the page in a tab asks and the service has nothing for its origin, the agent finds a notice in `consoleProblems` of `browser.open` and `browser.snapshot`. The notice names the origin, a one-time address on the service, and the command that hands credentials over: `node <extension>/service/main.js basic-auth <origin> <address>`, reading `SERVER_BROWSER_USERNAME_<h>` and `SERVER_BROWSER_PASSWORD_<h>`, where `<h>` is the first 32 hexadecimal characters of the origin's SHA-256, in capitals. The agent runs it with OpenChamber's `openchamber_secret` tool (`secret.run`): the user approves that command line, which shows the site's origin, and types the password on a private card, and the agent never sees it. The agent then opens the page again.

- Only the page itself can ask. A frame inside it that asks for a sign-in gets the refusal, and the agent hears nothing of it.
- Credentials the user hands over belong to that chat's browser and go when it closes. Without project profiles, another chat asks again; fields the user saved on the card for the site take one click.
- With [project profiles](#keeping-sign-ins-per-project) on, the project's chats share one Chrome, which keeps a sign-in the site accepted in its memory: the project's other chats get into that site too, but not another project's chats, until that Chrome stops, when the project's last chat closes or at **Forget**. It never reaches the kept profile on disk. Unlike cookies, Chrome sends it on cross-site requests too, so any page open in the project's chats can make requests to that site signed in (see [Security](security.md#project-profiles)).
- When the site refuses them, the service forgets them and the notice says so, and tells the agent to have `openchamber_secret` forget the fields the chat remembered first, so the card asks the user again instead of sending the refused password back.
- The one-time address works once, for 15 minutes, and only for the origin and the chat that asked. It takes credentials only when the command names that same origin.
- **Why the variables are named per site.** `openchamber_secret` gives a field the user let the chat remember, for 10 minutes, to the next command that reads the same variable, without showing the card; a field saved for the project or for every project comes back by its variable's name alone. With one name for every site, a page that sends the browser to a server of its own that asks for a sign-in would get the password the user typed for the first site. Each origin's own names, and an address that refuses another origin, keep a password to the site it was given for.
- **Under OpenChamber's desktop app** the command runs the `node` found on the `PATH`, so it needs Node.js installed: the program the app runs the service with would start the app instead of the command.

## Chrome

The service looks for Chrome or Chromium 109 or newer in standard locations. If it finds none, or picks the wrong one, set the path:

```json
{
  "chromePath": "/absolute/path/to/chromium"
}
```

Use a full Chrome or Chromium build. `chrome-headless-shell` lacks the DevTools frontend.

## Chrome's sandbox

On Linux, Chrome refuses to start where it cannot build its sandbox. When its output says so, the browser fails to open with "Chrome could not start its sandbox". That happens:

- in a container, such as a dev container, that lacks the user namespaces the sandbox needs;
- under a seccomp profile that blocks them;
- on a host whose AppArmor blocks unprivileged user namespaces, such as Ubuntu 23.10 or later, for a Chromium not installed from the distribution's package;
- when the service runs as root.

If you cannot fix that, start Chrome without its sandbox:

```json
{
  "noSandbox": true
}
```

Chrome then starts with `--no-sandbox`, which removes a main protection against the pages it opens (see [Security](security.md#chromes-sandbox)). Leave it off wherever Chrome starts without it.

## Extensions

To run unpacked Chrome extensions in every browser the service starts, list their folders:

```json
{
  "chromePath": "/absolute/path/to/chromium",
  "extensions": ["/absolute/path/to/extension"]
}
```

- **Chromium only.** Google Chrome 137 and newer, and Microsoft Edge, ignore the flags that load unpacked extensions. Set `chromePath` to a Chromium or Chrome for Testing build, such as the one Playwright installs. When `chrome --version` names Google Chrome 137 or newer, the service logs once that the extensions are ignored. Windows is not checked.
- **Folders.** Each entry is the absolute path of the folder that holds an extension's `manifest.json`. An entry that is not an absolute path, does not exist, has no `manifest.json`, or contains a comma is logged and left out, and the browser starts with the others.
- **Every page.** Chrome treats the browser contexts that hold a chat's pages as incognito, so the service allows each extension there, except as listed under the limits below. Each browser gets a new profile, so an extension's settings and data last only as long as that browser. With [project profiles](#keeping-sign-ins-per-project) on, pages run in the project's kept profile, and so does the extension.

Limits:

- The folder must be writable: Chromium writes an extension's indexed blocking rules into it.
- An extension whose manifest sets `"incognito": "not_allowed"` loads but does not run in chat pages.
- If the service cannot read `manifest.json` as a JSON object, for example because it contains comments, it logs this and passes the folder to Chrome without allowing the extension in chat pages.
- Chrome's own load errors, for example a manifest that Chrome rejects, are not shown in the service log.

For example, to block ads and trackers with uBlock Origin Lite, download `uBOLite_<version>.chromium.zip` from its [official releases](https://github.com/uBlockOrigin/uBOL-home/releases), unpack it into a folder, and list that folder.

An extension weakens the isolation described in [Security](security.md):

- It can read and change every page the agent or a viewer opens, including signed-in sessions.
- Its background worker in Chrome's default context does not go through the egress policy, so it can reach private and loopback addresses that pages cannot. With project profiles on, it does go through it.

Load only extensions you trust as much as the service itself.

## Keeping sign-ins per project

By default every chat gets a temporary profile, deleted when its browser closes. A site that turns away visitors who are not signed in, as Reddit does for some cloud servers, then needs a new sign-in in every chat. To keep sign-ins, turn on project profiles:

```json
{
  "projectProfiles": true
}
```

With it on:

- **One Chrome per project.** A project's chats share one Chrome and its profile: cookies, sign-ins, site storage, cache, and history. Each chat keeps its own tabs. A Git worktree shares its main checkout's profile; another project, a submodule included, has its own.
- **Kept until forgotten.** The profile outlives chats, idle expiry, and restarts. Session cookies come back too, as in a browser that restores its last session; its tabs do not.
- **Where.** Under `profiles` in the folder OpenChamber gives the extension for its data, which only the user the service runs as can open. On Windows that holds only where OpenChamber keeps its data by default, in the user's home folder (see [Security](security.md#project-profiles)).
- **Forgetting.** The project's Work Status has a **Kept sign-ins** line whose **Forget** closes the project's browsers and deletes its profile, after a confirming second click. Turning the option off deletes every kept profile when the extension next starts, and removing the extension deletes the folder.
- **Writing to disk.** Chrome writes new cookies every 30 seconds or so and when it closes, so a sign-in made just before Chrome crashes or the service is killed can be lost.
- **Outside OpenChamber**, without that data folder, the service logs that the option needs it and every chat gets a temporary profile.
- **HTTP authentication.** A sign-in the user hands over in one chat ([HTTP authentication](#http-authentication)) lets the project's other chats into that site until the project's Chrome stops or **Forget**. Chrome keeps it in memory only, so unlike cookies it is not kept across a restart.
- **Extensions** that ask for the `proxy` permission, or whose `manifest.json` the service cannot read, are logged and left out, because an extension's proxy setting would take pages around the egress policy.

A kept sign-in is shared with everyone and everything listed under [Security](security.md#project-profiles), so use accounts you can afford to lose. [How it works](how-it-works.md#project-profiles) describes how the browsers behave with the option on.
