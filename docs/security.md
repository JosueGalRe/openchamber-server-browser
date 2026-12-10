# Security

What the extension isolates, what it trusts, and how Chrome DevTools reach a page.

## The service

The service uses OpenChamber's authenticated loopback protocol.

- **It runs as the host user.** The host's service approval and declared executable names describe intent; they are not an operating-system sandbox.
- **Egress policy.** Every scope's browser traffic goes through the service's egress policy (see [Configuration](configuration.md)).
- **Extensions.** A loaded extension's own background worker is the exception: its traffic is not filtered, so loaded extensions are trusted code (see `extensions` in [Configuration](configuration.md#extensions)). With [project profiles](#project-profiles) on, it is filtered too.
- **HTTP authentication.** Credentials from `config.json` or handed over by the user stay in the service's memory and go only to the origin they were given for, as Chrome's answer to that origin's challenge. No route reads them back. The service's copy of credentials the user hands over belongs to the chat whose browser asked, and goes when that browser closes. Once the site accepts them, Chrome keeps that sign-in in memory and sends it with later requests to the site, cross-site ones included, which no `SameSite` holds back as it does cookies: any page open in that browser can make requests to the site signed in, and read the answers where the site's CORS allows. With project profiles on, that browser is the project's Chrome, shared by the project's chats (see [Project profiles](#project-profiles)). The route that takes them, `POST /basic-auth/<id>`, is the one route without the bearer: its id is 256 random bits, works once, expires after 15 minutes, and a request that carries `Origin`, as every browser POST does, is refused there. The command the user approves in `openchamber_secret` names the site's origin with the address; it reads the credentials from variables named after that origin, and the address takes credentials only for the origin it was made for, so a password the chat remembers or the user saved for one site never answers another site's challenge. Only the top-level page can ask the agent for credentials, never a frame inside it, and the notice names only the origin: the server's realm text never reaches the agent.
- **Local-origin grants** belong to the installation, not to a project or chat. They apply until configuration changes and the service restarts.
- **Domain grants** (`allowedDomains`) match the requested name and its subdomains on the listed ports, never a loopback address. They trust the domain's DNS: a name added under it can point at any private address, the OpenChamber machine's own network address or a Docker bridge such as `172.17.0.1` included, and so reach the machine's services that listen on every interface.

## Chrome's sandbox

`"noSandbox": true` turns off Chrome's sandbox in a browser that opens untrusted pages: anything the agent or a person browses to. A page that exploits a bug in Chrome's renderer then runs as the host user, with that user's files, credentials and network, and it can connect without going through the egress policy. Use it only where Chrome cannot start otherwise (see [Configuration](configuration.md#chromes-sandbox)).

## Scopes and viewers

Each project/chat pair gets its own Chrome process and temporary profile, unless [project profiles](#project-profiles) are on. Agent calls without both fields fail closed instead of reusing another chat's browser.

The visible scope is one selection shared by every viewer. It is a convenience view, not an authorization boundary between mutually untrusted viewers. Only the viewer holding control can use the dock, and input or a dock command made on a picture of an earlier view is refused. Typing from the dock's keyboard button is narrower still: it needs that viewer to hold control, since the text lands wherever the page's focus is. Work Status's **Close** is different: anyone who can see the section can stop a project's browser after a confirming second click, even while another viewer holds control.

## Project profiles

`projectProfiles` is off by default. Turned on in `config.json` ([Configuration](configuration.md#keeping-sign-ins-per-project)), it gives up the separation between a project's chats in exchange for sign-ins that last:

- **Shared by the project.** One Chrome and one kept profile serve every chat of a project and of its worktrees. Every chat, the agent in each, and every viewer of the panel use the project's sign-ins: pages open signed in, and DevTools show the profile's cookies. Each chat still reaches only its own tabs through the agent's actions and the dock. The dock's **Open for this chat** names its project without OpenChamber attesting it, so any viewer can open a browser on any project's kept profile. A loaded extension that can see tabs sees every chat's tabs in the project.
- **Who can read it on disk.** The profile lives in the folder OpenChamber gives the extension for its data, in a folder only the service's user can open (mode 0700). Windows has no such modes: there the folder has the access it inherits from OpenChamber's data folder. Where OpenChamber keeps its data by default, in the user's home folder, that is the user, the system, and administrators, as root on Linux and macOS; with `OPENCHAMBER_DATA_DIR` elsewhere, whoever that folder lets in, which at the top of a drive other than the system's is every user of the machine. Anything running as that user can read it, including agents' shell tools and other extensions' services, and so can backups of that folder. Chrome's encryption of the cookies there adds nothing to those file permissions:
  - On Linux the service already passes `--password-store=basic`.
  - On macOS it passes `--use-mock-keychain`, so Chrome never takes its key from the login Keychain. A locked Keychain would withhold that key, and a Chrome or Chromium build signed differently from the one that stored it would make macOS ask the user, who may not be at the server. While Chrome runs, the same user can read its cookies through its loopback debugging port anyway.
  - On Windows, Chrome's own encryption for the user applies. It is untested.
- **The egress policy.** The profile's own browser context cannot take a proxy of its own, so the policy proxy is set for the whole Chrome on its command line: pages, extensions' background workers, and Chrome's own requests go through it. An extension's proxy setting would outrank that, so an extension that asks for the `proxy` permission, or whose manifest the service cannot read, is not loaded. A Chrome policy installed on the machine that sets a proxy (`ProxySettings`) would outrank it too, and an extension's native messaging host is a program of its own, outside it.
- **DevTools.** Cookie commands stay bound to the scope's context, which is now the project's profile. Recording a performance trace is refused, since a trace covers every tab in the project's Chrome.
- **HTTP authentication.** A sign-in the user hands over in one chat, for a site that asks for HTTP authentication, lets the project's other chats into that site too, never another project's: Chrome keeps the username and password the site accepted in the project's Chrome and sends them from every chat of it. They stay in Chrome's memory and never reach the kept profile on disk, and they last until the project's Chrome stops, when its last chat closes, at **Forget**, or when the service stops. The service's own copy stays with the chat that asked. The one real difference from the project's cookies: Chrome sends these credentials on cross-site requests too, with nothing like `SameSite`, so any page open in any of the project's chats can make requests to that site signed in, reading the answers only where the site's CORS allows, as a page in the chat that received them already could.
- **One Chrome for the project.** A crash of the project's Chrome ends the browser of every chat in the project. Work Status's **Close** closes one chat's tabs; Chrome stops with the project's last chat.
- **Forgetting.** Anyone who can see a project's Work Status can **Forget** its kept profile after a confirming second click, which also closes that project's browsers. Turning the option off deletes every kept profile at the next start.

## Chrome DevTools

DevTools never get raw access to Chrome. The frontend runs in a browser context of its own and reaches the inspected tab only through a relay in the service.

**The relay:**

- listens on a random loopback port;
- accepts only the frontend's `devtools://devtools` origin, with a 32-byte token that is new each time DevTools open;
- caps messages and buffering at 64 MiB.

**The relay's policy:**

- **Passes:** the page's own protocol domains and the targets the page owns.
- **Refuses:**
  - the `Browser` domain, other targets, and stream handles it did not hand out;
  - downloads, file uploads and drops from the server's disk, and device-metrics overrides.
- **Drops the connection:** on navigation to anything but http(s) or `about:blank`.
- **Binds:** cookie commands to the scope's context.
- **Refuses, with project profiles on:** tracing, which would cover the other chats' tabs.

**The frontend itself:**

- its own traffic goes through the scope's egress policy, apart from the relay port;
- pages it tries to open are closed;
- what it copies goes to the service, which hands it to the viewer's clipboard instead of the server's.

## Development-server discovery

Discovery trusts process ownership, not intent. With it on, any page the agent or a person opens can send requests to every eligible loopback listener. Discovery runs `lsof`, and `ps` on macOS; both are declared in the manifest. It never widens access beyond loopback.

## How Chrome presents itself

Chrome runs headless but presents itself as regular Chrome, because Google refuses sign-in from a browser that says it is automated.

- **User-Agent.** It names `Chrome` instead of `HeadlessChrome`, with the major version that `chrome --version` reports. On Windows the version comes from `chrome.exe`'s version resource. If neither gives a version, Chrome keeps its `HeadlessChrome` User-Agent. Each tab also gets the same User-Agent with its client hints (brands, full version, platform, architecture), because the flag alone makes Chrome send the high-entropy hints empty. The platform version stays empty.
- **Automation flag.** `navigator.webdriver` is false.
- **Pixel ratio.** While a viewer is attached, pages see the viewer's `devicePixelRatio`, as on that viewer's own display.

Pages therefore cannot tell from those signals that an agent may be driving the browser.
