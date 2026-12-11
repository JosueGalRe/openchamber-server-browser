import { execFile, spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { connectCdp } from "./cdp-client.js";
import { PhraseError } from "./phrase.js";

const MINIMUM_CHROME_MAJOR_VERSION = 109;
// What Chrome on Linux says on stderr when it cannot start its sandbox: without user
// namespaces, under a seccomp profile or AppArmor restriction that blocks them, or as root.
const SANDBOX_FAILURE =
  /No usable sandbox|Running as root without --no-sandbox|Failed to move to new namespace/;
const SYSTEM_NAMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
// The platform part of Chrome's reduced User-Agent is frozen per OS.
const USER_AGENT_PLATFORMS = Object.freeze({
  darwin: "Macintosh; Intel Mac OS X 10_15_7",
  linux: "X11; Linux x86_64",
  win32: "Windows NT 10.0; Win64; x64",
});
const VERSION_RESOURCE_KEY = Buffer.from("VS_VERSION_INFO\0", "utf16le");
const FIXED_FILE_INFO_SIGNATURE = 0xfeef04bd;

const executable = (candidate) => {
  try {
    fs.accessSync(candidate, process.platform === "win32" ? fs.constants.F_OK : fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
};

const systemCandidates = () => {
  if (process.platform === "darwin") {
    return ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
  }
  if (process.platform === "win32") {
    const roots = [
      process.env.PROGRAMFILES,
      process.env["PROGRAMFILES(X86)"],
      process.env.LOCALAPPDATA,
    ].filter(Boolean);
    return roots.map((root) => path.join(root, "Google", "Chrome", "Application", "chrome.exe"));
  }
  const entries = String(process.env.PATH || "")
    .split(path.delimiter)
    .filter(Boolean);
  return [...entries, "/usr/bin", "/usr/sbin", "/usr/local/bin", "/snap/bin"].flatMap((entry) =>
    SYSTEM_NAMES.map((name) => path.join(entry, name)),
  );
};

export const resolveChromePath = (configuredPath) => {
  if (configuredPath) {
    if (executable(configuredPath)) return configuredPath;
    throw new Error(
      `config.chromePath is not an executable Chrome or Chromium binary: ${configuredPath}`,
    );
  }
  const discovered = systemCandidates().find(executable);
  if (discovered) return discovered;
  throw new Error("Chrome or Chromium was not found. Set chromePath in config.json.");
};

const parseEndpoint = (contents) => {
  const [portLine, socketPath] = contents.split(/\r?\n/);
  const port = Number.parseInt(portLine?.trim() || "", 10);
  const suffix = socketPath?.trim() || "";
  if (!Number.isInteger(port) || !suffix.startsWith("/devtools/browser/")) return null;
  return `ws://127.0.0.1:${port}${suffix}`;
};

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Headless Chrome calls itself HeadlessChrome, and Google then refuses sign-in
// ("This browser or app may not be secure"). The flag, unlike a per-page
// override, also covers popups and workers. It empties the high-entropy client
// hints, which each tab gets back through userAgentOverride.
// In a VS_VERSIONINFO resource, VS_FIXEDFILEINFO starts 34 bytes after the key,
// and the major version is the high word of its dwFileVersionMS.
export const windowsChromeMajor = (image) => {
  for (
    let key = image.indexOf(VERSION_RESOURCE_KEY);
    key >= 0;
    key = image.indexOf(VERSION_RESOURCE_KEY, key + 1)
  ) {
    const fixed = key + 34;
    if (fixed + 12 <= image.length && image.readUInt32LE(fixed) === FIXED_FILE_INFO_SIGNATURE) {
      return image.readUInt16LE(fixed + 10);
    }
  }
  return null;
};

// Chrome 156 handles --version only on POSIX: chrome.exe ignores it and opens a
// normal browser window, so on Windows the version comes from the executable.
const chromeMajorVersion = async (binary) => {
  if (process.platform === "win32") return windowsChromeMajor(await fs.promises.readFile(binary));
  const { stdout } = await promisify(execFile)(binary, ["--version"], { timeout: 5_000 });
  return Number.parseInt(stdout.match(/(\d+)\.\d+\.\d+\.\d+/)?.[1] ?? "", 10);
};

const userAgentString = (platform, major) =>
  `Mozilla/5.0 (${platform}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`;

const userAgentArgs = async (binary) => {
  const platform = USER_AGENT_PLATFORMS[process.platform];
  if (!platform) return [];
  try {
    const major = await chromeMajorVersion(binary);
    // Also rejects a launcher shim's own version standing in for Chrome's.
    if (!(major >= MINIMUM_CHROME_MAJOR_VERSION)) return [];
    return [`--user-agent=${userAgentString(platform, major)}`];
  } catch {
    return [];
  }
};

const CLIENT_HINT_PLATFORMS = Object.freeze({ darwin: "macOS", linux: "Linux", win32: "Windows" });
const CLIENT_HINT_ARCHITECTURES = Object.freeze({
  arm64: { architecture: "arm", bitness: "64" },
  ia32: { architecture: "x86", bitness: "32" },
  x64: { architecture: "x86", bitness: "64" },
});

// With --user-agent, Chrome sends the high-entropy client hints empty, so a site that asks
// for them (Accept-CH) reads, for example, an empty Sec-CH-UA-Full-Version. SAP Web Dynpro
// then takes the browser version as 0.0 and refuses the browser. Each tab therefore gets
// the same User-Agent through Emulation.setUserAgentOverride, with the metadata filled in
// from the version Chrome reports. The platform version stays empty: Chrome derives it from
// OS internals that the service cannot read the same way.
export const userAgentOverride = ({
  product,
  branded = false,
  platform = process.platform,
  arch = process.arch,
}) => {
  const userAgentPlatform = USER_AGENT_PLATFORMS[platform];
  const hintPlatform = CLIENT_HINT_PLATFORMS[platform];
  const fullVersion = String(product ?? "").match(/\/(\d+(?:\.\d+){3})$/)?.[1];
  if (!userAgentPlatform || !hintPlatform || !fullVersion) return null;
  const major = fullVersion.split(".")[0];
  if (!(Number(major) >= MINIMUM_CHROME_MAJOR_VERSION)) return null;
  const names = ["Chromium", ...(branded ? ["Google Chrome"] : [])];
  const { architecture = "", bitness = "" } = CLIENT_HINT_ARCHITECTURES[arch] ?? {};
  return {
    userAgent: userAgentString(userAgentPlatform, major),
    userAgentMetadata: {
      brands: [
        { brand: "Not-A.Brand", version: "99" },
        ...names.map((brand) => ({ brand, version: major })),
      ],
      fullVersionList: [
        { brand: "Not-A.Brand", version: "99.0.0.0" },
        ...names.map((brand) => ({ brand, version: fullVersion })),
      ],
      fullVersion,
      platform: hintPlatform,
      platformVersion: "",
      architecture,
      bitness,
      model: "",
      mobile: false,
      wow64: false,
    },
  };
};

const isBrandedChrome = (binary) => /google[\\/ -]?chrome/i.test(binary);

// Google Chrome 137 and newer ignore --load-extension; Chromium and Chrome for Testing still honor it.
export const ignoresExtensionFlags = (versionText) =>
  Number(/^Google Chrome (\d+)\./.exec(String(versionText).trim())?.[1]) >= 137;

let warnedAboutBrandedChrome = false;

const warnIfExtensionsIgnored = async (binary, log) => {
  // chrome.exe ignores --version and opens a window, so Windows is not checked.
  if (warnedAboutBrandedChrome || process.platform === "win32") return;
  try {
    const { stdout } = await promisify(execFile)(binary, ["--version"], { timeout: 5_000 });
    if (!ignoresExtensionFlags(stdout)) return;
    warnedAboutBrandedChrome = true;
    log(
      `${stdout.trim()} ignores extensions loaded from config.extensions; set chromePath to a Chromium or Chrome for Testing build to use them.`,
    );
  } catch {}
};

// Chrome names an unpacked extension after its manifest key, or else after its absolute folder path.
// As Chromium's ParsePEMKeyBytes does, a key in PEM armor counts only what lies between its header and footer.
const keyBytes = (key) =>
  Buffer.from(
    key.startsWith("-----BEGIN")
      ? (/^-----BEGIN[\s\S]*?KEY-----([\s\S]*)-----END/.exec(key)?.[1] ?? "")
      : key,
    "base64",
  );

const extensionId = (folder, manifest) => {
  const source =
    typeof manifest.key === "string"
      ? keyBytes(manifest.key)
      : process.platform === "win32"
        ? Buffer.from(
            folder.replace(/^[a-z]:/, (drive) => drive.toUpperCase()),
            "utf16le",
          )
        : Buffer.from(folder);
  const hex = crypto.createHash("sha256").update(source).digest("hex").slice(0, 32);
  return [...hex].map((digit) => String.fromCharCode(97 + Number.parseInt(digit, 16))).join("");
};

const readExtension = (entry) => {
  if (typeof entry !== "string" || !path.isAbsolute(entry))
    return { problem: "it is not an absolute path" };
  let folder;
  try {
    folder = fs.realpathSync(entry);
    if (!fs.statSync(folder).isDirectory()) return { problem: "it is not a folder" };
  } catch {
    return { problem: "it does not exist" };
  }
  // Chrome splits its extension list at commas.
  if (folder.includes(",")) return { problem: "Chrome cannot load a path that contains a comma" };
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"), "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return { problem: "it has no manifest.json" };
  }
  // Chrome also reads manifests that JSON.parse rejects, such as ones with comments, so such a folder still loads; only its id is unknown.
  if (manifest === null || typeof manifest !== "object" || Array.isArray(manifest))
    return { folder, id: null };
  const proxy = [manifest.permissions, manifest.optional_permissions].some(
    (list) => Array.isArray(list) && list.includes("proxy"),
  );
  return { folder, id: extensionId(folder, manifest), proxy };
};

// An extension's proxy setting outranks the --proxy-server a kept profile's
// Chrome gets, and would take pages around the egress policy.
const keptProfileProblem = ({ id, proxy }) => {
  if (!id)
    return "the service cannot read its manifest.json to check that it leaves Chrome's proxy alone, which projectProfiles needs";
  if (proxy)
    return 'it asks for the "proxy" permission, which would take pages around the egress policy while projectProfiles is on';
  return undefined;
};

// Pages run in browser contexts the service creates, which Chrome treats as
// incognito, so each extension is also allowed there through the new profile's
// preferences. A folder that cannot be used is logged and left out.
export const extensionSetup = (entries, log = console.error, { keptProfile = false } = {}) => {
  const extensions = entries.flatMap((entry) => {
    const read = readExtension(entry);
    const { problem = keptProfile ? keptProfileProblem(read) : undefined, ...extension } = read;
    const name = typeof entry === "string" && entry ? entry : JSON.stringify(entry);
    if (problem) {
      log(`Skipping extension ${name} from config.extensions: ${problem}.`);
      return [];
    }
    if (!extension.id)
      log(
        `Loading extension ${name} from config.extensions without allowing it in chat pages: the service cannot read its manifest.json as a JSON object.`,
      );
    return [extension];
  });
  if (extensions.length === 0) return { args: [], preferences: null };
  const folders = extensions.map(({ folder }) => folder).join(",");
  const ids = extensions.flatMap(({ id }) => (id ? [id] : []));
  return {
    args: [`--disable-extensions-except=${folders}`, `--load-extension=${folders}`],
    preferences: {
      extensions: { settings: Object.fromEntries(ids.map((id) => [id, { incognito: true }])) },
    },
  };
};

const probeVersion = async (endpoint) => {
  const cdp = await connectCdp(endpoint, { commandTimeoutMs: 5_000 });
  try {
    const version = await cdp.send("Browser.getVersion");
    const match = `${version.product ?? ""} ${version.userAgent ?? ""}`.match(
      /(?:Chrome|Chromium)\/(\d+)/i,
    );
    if (!match) throw new Error("Chrome returned no recognizable major version");
    const major = Number.parseInt(match[1], 10);
    if (major < MINIMUM_CHROME_MAJOR_VERSION) {
      throw new Error(
        `Chrome ${MINIMUM_CHROME_MAJOR_VERSION}+ is required, but Chrome ${major} was found`,
      );
    }
    return { ...version, major };
  } finally {
    cdp.close();
  }
};

const PROFILE_PREFIX = "openchamber-server-browser-";

// On Windows the host's SIGTERM ends the service at once, so close() never
// removes the profiles, with their cookies. At the next start, a profile whose
// Chrome is gone is removed. A running Chrome keeps `lockfile` open without
// sharing, so a profile whose lockfile cannot be deleted is in use and stays.
// Another service instance creates its profile before its Chrome takes the
// lockfile, so a profile created within `minAgeMs` stays too.
export const removeAbandonedProfiles = async ({
  platform = process.platform,
  root = os.tmpdir(),
  files = fs.promises,
  now = Date.now(),
  minAgeMs = 60_000,
} = {}) => {
  if (platform !== "win32") return [];
  const removed = [];
  let entries;
  try {
    entries = await files.readdir(root, { withFileTypes: true });
  } catch {
    return removed;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith(PROFILE_PREFIX)) continue;
    const directory = path.join(root, entry.name);
    try {
      const { birthtimeMs } = await files.stat(directory);
      if (now - birthtimeMs < minAgeMs) continue;
      await files.rm(path.join(directory, "lockfile"), { force: true });
      await files.rm(directory, { recursive: true, force: true });
      removed.push(directory);
    } catch {}
  }
  return removed;
};

const waitForExit = (processToWait) => {
  if (!processToWait || processToWait.exitCode !== null || processToWait.signalCode !== null)
    return Promise.resolve();
  return new Promise((resolve) => processToWait.once("exit", resolve));
};

const running = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

// A Chrome the service could not stop, as when the host killed the service,
// still holds a kept profile, and Chrome refuses a second one on it. Four and
// a half seconds at most, which still leaves a launch inside an agent request.
export const closeStrayChrome = async (directory) => {
  // On Linux and macOS, Chrome names itself in the lock as host-pid.
  const lock = path.join(directory, "SingletonLock");
  const pid = Number(/-(\d+)$/.exec(await fs.promises.readlink(lock).catch(() => ""))?.[1]);
  // A lock naming a Chrome that has stopped is one the next Chrome takes over.
  const endpoint =
    !(pid > 0) || running(pid)
      ? parseEndpoint(
          await fs.promises
            .readFile(path.join(directory, "DevToolsActivePort"), "utf8")
            .catch(() => ""),
        )
      : null;
  const cdp = endpoint
    ? await connectCdp(endpoint, { handshakeTimeoutMs: 500, commandTimeoutMs: 500 }).catch(
        () => null,
      )
    : null;
  if (cdp) {
    // Chrome's processes write the profile, and on Windows hold its files, until they exit.
    // There the profile names no pid, so Chrome lists them.
    const { processInfo } = (await cdp.send("SystemInfo.getProcessInfo").catch(() => null)) ?? {};
    const pids = processInfo?.map(({ id }) => id) ?? (pid > 0 ? [pid] : []);
    await cdp.send("Browser.close").catch(() => {});
    cdp.close();
    const stopped = async (milliseconds) => {
      const deadline = Date.now() + milliseconds;
      while (Date.now() < deadline && pids.some(running)) await wait(50);
    };
    await stopped(2_000);
    for (const id of pids.filter(running)) {
      try {
        process.kill(id, "SIGKILL");
      } catch {}
    }
    await stopped(1_000);
  }
  // A port file from an earlier Chrome would read as this launch's.
  await fs.promises.rm(path.join(directory, "DevToolsActivePort"), { force: true });
};

const prepareKeptProfile = async (directory) => {
  await fs.promises.mkdir(directory, { recursive: true, mode: 0o700 });
  const stat = await fs.promises.lstat(directory);
  if (!stat.isDirectory() || (process.getuid && stat.uid !== process.getuid())) {
    throw new Error(
      `Cannot keep a Chrome profile in ${directory}: it is not a folder this user owns`,
    );
  }
  await fs.promises.chmod(directory, 0o700);
  await closeStrayChrome(directory);
  // --restore-last-session brings the last session's cookies back; without
  // these files it has no tabs to reopen, which would belong to no chat.
  for (const name of ["Sessions", "Sessions_Encrypted"]) {
    await fs.promises.rm(path.join(directory, "Default", name), {
      recursive: true,
      force: true,
      maxRetries: 3,
    });
  }
};

// Chrome writes cookies to disk every 30 seconds or so, and on a normal exit.
// Two and a half seconds at most, inside the host's five-second stop.
const closeGracefully = async (endpoint, exited) => {
  const cdp = await connectCdp(endpoint, { handshakeTimeoutMs: 500, commandTimeoutMs: 500 }).catch(
    () => null,
  );
  if (!cdp) return;
  await cdp.send("Browser.close").catch(() => {});
  await Promise.race([exited, wait(1_500)]);
  cdp.close();
};

// keptProfile is a project's profile folder, kept across launches. Its pages
// use the profile's own context, which has no proxy of its own, so the policy
// proxy goes on the command line for all of Chrome.
export const createChromeProcess = ({
  chromePath = null,
  extensions = [],
  noSandbox = false,
  startupTimeoutMs = 15_000,
  failureHoldMs = 5_000,
  keptProfile = null,
  proxyServer = null,
} = {}) => {
  let launchPromise = null;
  // When the failed start's clean-up finished; null while a start runs or none failed.
  let failedAt = null;
  let child = null;
  let profileDir = null;
  let result = null;
  let closed = false;
  const exitListeners = new Set();

  const removeProfile = async () => {
    if (!profileDir) return;
    const directory = profileDir;
    profileDir = null;
    // On Windows, Chrome's helper processes hold the profile's files for a moment after Chrome exits.
    if (!keptProfile)
      await fs.promises.rm(directory, { recursive: true, force: true, maxRetries: 5 });
  };

  const killChild = () => {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    if (process.platform !== "win32" && Number.isInteger(child.pid)) {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {}
    }
    try {
      child.kill("SIGKILL");
    } catch {}
  };

  const launch = async () => {
    const binary = resolveChromePath(chromePath);
    if (keptProfile) {
      profileDir = keptProfile;
      await prepareKeptProfile(profileDir);
    } else {
      profileDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), PROFILE_PREFIX));
      await fs.promises.chmod(profileDir, 0o700);
    }
    const userAgent = await userAgentArgs(binary);
    const extension = extensionSetup(extensions, console.error, {
      keptProfile: Boolean(keptProfile),
    });
    if (extension.preferences) {
      // A kept profile's pages are not incognito, and its own Preferences stay.
      if (!keptProfile) {
        await fs.promises.mkdir(path.join(profileDir, "Default"));
        await fs.promises.writeFile(
          path.join(profileDir, "Default", "Preferences"),
          JSON.stringify(extension.preferences),
        );
      }
      await warnIfExtensionsIgnored(binary, console.error);
    }
    if (closed) throw new Error("Chrome launch was cancelled");
    child = spawn(
      binary,
      [
        "--headless=new",
        // Headless mode sets navigator.webdriver, which Google sign-in also refuses.
        "--disable-blink-features=AutomationControlled",
        ...userAgent,
        "--webrtc-ip-handling-policy=disable_non_proxied_udp",
        "--remote-debugging-port=0",
        "--remote-debugging-address=127.0.0.1",
        `--user-data-dir=${profileDir}`,
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-background-networking",
        "--disable-component-update",
        "--disable-sync",
        "--password-store=basic",
        ...(noSandbox ? ["--no-sandbox"] : []),
        ...(keptProfile
          ? [
              `--proxy-server=http://${proxyServer}`,
              "--proxy-bypass-list=<-loopback>",
              // Keeps session cookies, as a browser that restores its last session does.
              "--restore-last-session",
              // Without it, macOS Chrome takes its cookie key from the login Keychain,
              // which a locked Keychain withholds and another build must ask the user for.
              ...(process.platform === "darwin" ? ["--use-mock-keychain"] : []),
            ]
          : []),
        ...extension.args,
        "about:blank",
      ],
      {
        env: { ...process.env },
        stdio: ["ignore", "ignore", "pipe"],
        detached: process.platform !== "win32",
        windowsHide: true,
      },
    );
    // Chrome's stderr while it starts says why it could not; later output is drained and dropped.
    // The sandbox line comes before stack traces that can push it out of the tail, so it is noted as it passes.
    let stderr = "";
    let sandboxFailed = false;
    child.stderr.on("data", (chunk) => {
      if (result) return;
      stderr = `${stderr}${chunk}`.slice(-4_096);
      sandboxFailed ||= SANDBOX_FAILURE.test(stderr);
    });
    // Chrome's helpers can hold the pipe open, which must not keep the service running.
    child.stderr.unref();
    const stderrClosed = new Promise((resolve) => child.stderr.once("close", resolve));
    let exitError = null;
    child.once("error", (error) => {
      exitError = new Error(`Chrome failed to spawn: ${error.message}`);
    });
    const launched = child;
    child.once("exit", (code, signal) => {
      // A failed start's child can exit after a later start has taken over.
      if (closed || child !== launched) return;
      if (!result)
        exitError = new Error(
          `Chrome exited during startup (code ${code ?? "null"}, signal ${signal ?? "none"})`,
        );
      else for (const listener of exitListeners) listener({ code, signal });
    });

    const deadline = Date.now() + startupTimeoutMs;
    const activePortPath = path.join(profileDir, "DevToolsActivePort");
    let endpoint = null;
    while (!endpoint && Date.now() < deadline) {
      if (closed) throw new Error("Chrome launch was cancelled");
      if (exitError) {
        // Chrome's last words can still be in the pipe when its exit is seen.
        await Promise.race([stderrClosed, wait(500)]);
        throw sandboxFailed ? new PhraseError("error.chromeSandbox") : exitError;
      }
      try {
        endpoint = parseEndpoint(await fs.promises.readFile(activePortPath, "utf8"));
      } catch {}
      if (!endpoint) await wait(40);
    }
    if (!endpoint) throw new Error("Timed out waiting for Chrome DevTools readiness");
    const version = await probeVersion(endpoint);
    if (closed) throw new Error("Chrome launch was cancelled");
    const override = userAgent.length
      ? userAgentOverride({ product: version.product, branded: isBrandedChrome(binary) })
      : null;
    result = { endpoint, version, userAgentOverride: override, process: child, profileDir };
    return result;
  };

  return {
    ensure() {
      if (closed) return Promise.reject(new Error("Chrome process manager is closed"));
      if (result) return Promise.resolve(result);
      // Actions queued behind a failed start reach here right after it and get its failure at once;
      // a later call forgets it and starts Chrome again.
      if (failedAt !== null && Date.now() - failedAt >= failureHoldMs) {
        launchPromise = null;
        failedAt = null;
      }
      if (!launchPromise) {
        launchPromise = launch().catch(async (error) => {
          killChild();
          try {
            await removeProfile();
          } finally {
            failedAt = Date.now();
          }
          throw error;
        });
      }
      return launchPromise;
    },
    async close() {
      if (closed) return;
      closed = true;
      const processToWait = child;
      const exited = waitForExit(processToWait);
      if (keptProfile && result) await closeGracefully(result.endpoint, exited);
      killChild();
      await launchPromise?.catch(() => {});
      await exited;
      await removeProfile();
      child = null;
      result = null;
    },
    onExit(listener) {
      exitListeners.add(listener);
      return () => exitListeners.delete(listener);
    },
    get process() {
      return child;
    },
    get profileDir() {
      return profileDir;
    },
  };
};
