import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "vite-plus/test";
import {
  createChromeProcess,
  extensionSetup,
  ignoresExtensionFlags,
  removeAbandonedProfiles,
  resolveChromePath,
  userAgentOverride,
  windowsChromeMajor,
} from "../src/chrome-process.js";
import { PhraseError } from "../src/phrase.js";

let chromePath = null;
try {
  chromePath = resolveChromePath();
} catch {}

test(
  "removes profiles a killed service left behind on Windows, but not one a Chrome still uses",
  {
    skip:
      process.platform !== "win32" ? "Windows only" : chromePath ? false : "Chrome is unavailable",
  },
  async (context) => {
    // Given a profile with cookies from a service the host killed, an unrelated folder, and a running Chrome.
    const abandoned = fs.mkdtempSync(path.join(os.tmpdir(), "openchamber-server-browser-"));
    fs.mkdirSync(path.join(abandoned, "Default"));
    fs.writeFileSync(path.join(abandoned, "Default", "Cookies"), "cookies");
    fs.writeFileSync(path.join(abandoned, "lockfile"), "");
    const unrelated = fs.mkdtempSync(path.join(os.tmpdir(), "openchamber-other-"));
    context.onTestFinished(() => fs.rmSync(unrelated, { recursive: true, force: true }));
    const chrome = createChromeProcess({ chromePath });
    context.onTestFinished(() => chrome.close());
    const { profileDir } = await chrome.ensure();

    // When a new service starts two minutes later, then only the abandoned profile is gone.
    const removed = await removeAbandonedProfiles({ now: Date.now() + 120_000 });
    assert.ok(removed.includes(abandoned));
    assert.equal(fs.existsSync(abandoned), false);
    assert.equal(fs.existsSync(path.join(profileDir, "DevToolsActivePort")), true);
    assert.ok(!removed.includes(profileDir));
    assert.equal(fs.existsSync(unrelated), true);
  },
);

test("leaves profiles alone where the service cleans up on SIGTERM", async () => {
  let read = false;
  const files = {
    readdir: async () => {
      read = true;
      return [];
    },
  };
  assert.deepEqual(await removeAbandonedProfiles({ platform: "linux", files }), []);
  assert.equal(read, false);
});

test("leaves a profile alone that another service created in the last minute, before its Chrome took the lockfile", async () => {
  // Given one profile created 10 seconds ago and one created two minutes ago, neither locked.
  const now = 1_000_000_000;
  const created = {
    "openchamber-server-browser-young": now - 10_000,
    "openchamber-server-browser-old": now - 120_000,
  };
  const deleted = [];
  const files = {
    readdir: async () => Object.keys(created).map((name) => ({ name, isDirectory: () => true })),
    stat: async (directory) => ({ birthtimeMs: created[path.basename(directory)] }),
    rm: async (target) => {
      deleted.push(target);
    },
  };

  // When the sweep runs, then it removes only the old one.
  const removed = await removeAbandonedProfiles({
    platform: "win32",
    root: "C:\\Temp",
    files,
    now,
  });
  assert.deepEqual(removed, [path.join("C:\\Temp", "openchamber-server-browser-old")]);
  assert.ok(deleted.every((target) => !target.includes("young")));
});

// A VS_VERSIONINFO resource as chrome.exe carries it: lengths and type, the key,
// padding to a 32-bit boundary, then VS_FIXEDFILEINFO.
const versionResource = (major, minor, build, patch) => {
  const fixed = Buffer.alloc(52);
  fixed.writeUInt32LE(0xfeef04bd, 0);
  fixed.writeUInt32LE(0x00010000, 4);
  fixed.writeUInt32LE(major * 0x10000 + minor, 8);
  fixed.writeUInt32LE(build * 0x10000 + patch, 12);
  return Buffer.concat([
    Buffer.alloc(6),
    Buffer.from("VS_VERSION_INFO\0", "utf16le"),
    Buffer.alloc(2),
    fixed,
  ]);
};

test("reads Chrome's major version from a Windows executable", () => {
  // Given an executable whose version resource says 156.0.8078.73, after stray signature bytes and an
  // unrelated mention of the key, as in the real chrome.exe.
  const image = Buffer.concat([
    Buffer.from([0xbd, 0x04, 0xef, 0xfe, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x7c, 0x24]),
    Buffer.alloc(52),
    Buffer.from("VS_VERSION_INFO\0", "utf16le"),
    Buffer.alloc(64),
    versionResource(156, 0, 8078, 73),
  ]);

  // Then the major version is 156, and an executable without the resource has none.
  assert.equal(windowsChromeMajor(image), 156);
  assert.equal(windowsChromeMajor(Buffer.alloc(256)), null);
  assert.equal(windowsChromeMajor(versionResource(156, 0, 8078, 73).subarray(0, 50)), null);
});

test("fills the client hints that --user-agent leaves empty", () => {
  // Given headless Chrome 157.0.8103.52 from the Google Chrome install on 64-bit Windows.
  const override = userAgentOverride({
    product: "HeadlessChrome/157.0.8103.52",
    branded: true,
    platform: "win32",
    arch: "x64",
  });

  // Then the tab override repeats the launch User-Agent and carries the full version.
  assert.equal(
    override.userAgent,
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36",
  );
  const metadata = override.userAgentMetadata;
  assert.equal(metadata.fullVersion, "157.0.8103.52");
  assert.deepEqual(
    metadata.brands.map(({ brand }) => brand),
    ["Not-A.Brand", "Chromium", "Google Chrome"],
  );
  assert.deepEqual(metadata.fullVersionList.at(-1), {
    brand: "Google Chrome",
    version: "157.0.8103.52",
  });
  assert.equal(metadata.platform, "Windows");
  assert.equal(metadata.architecture, "x86");
  assert.equal(metadata.bitness, "64");
  assert.equal(metadata.mobile, false);
  assert.ok(!JSON.stringify(override).includes("Headless"));
});

test("names no Google Chrome brand for Chromium, and gives up on what it cannot read", () => {
  const chromium = userAgentOverride({
    product: "HeadlessChrome/157.0.8103.52",
    platform: "linux",
    arch: "arm64",
  });
  assert.deepEqual(
    chromium.userAgentMetadata.brands.map(({ brand }) => brand),
    ["Not-A.Brand", "Chromium"],
  );
  assert.equal(chromium.userAgentMetadata.platform, "Linux");
  assert.equal(chromium.userAgentMetadata.architecture, "arm");

  assert.equal(
    userAgentOverride({ product: "HeadlessChrome/157.0.8103.52", platform: "freebsd" }),
    null,
  );
  assert.equal(
    userAgentOverride({ product: "HeadlessChrome/108.0.5359.71", platform: "win32" }),
    null,
  );
  assert.equal(userAgentOverride({ product: "HeadlessChrome", platform: "win32" }), null);
});

test("loads usable extension folders and allows them in the pages' incognito contexts", (context) => {
  // Given two extension folders, and entries that cannot be loaded.
  // Chrome is given resolved paths, and macOS's temporary folder is behind a symlink.
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "server-browser-extensions-")),
  );
  context.onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  const folder = (name, manifest) => {
    const directory = path.join(root, name);
    fs.mkdirSync(directory);
    if (manifest !== undefined) fs.writeFileSync(path.join(directory, "manifest.json"), manifest);
    return directory;
  };
  const first = folder("first", '{"manifest_version":3,"name":"First","version":"1"}');
  const second = folder("second", '{"manifest_version":3,"name":"Second","version":"1"}');
  const empty = folder("empty");
  // Chromium accepts comments in a manifest; JSON.parse does not.
  const commented = folder(
    "commented",
    '{ // a comment\n"manifest_version":3,"name":"Commented","version":"1"}',
  );
  // An array is valid JSON but not a manifest object.
  const array = folder("array", "[]");
  const comma = folder("a,b", "{}");
  const file = path.join(root, "manifest-file.json");
  fs.writeFileSync(file, "{}");
  const logged = [];
  const log = (message) => logged.push(message);

  // When none is configured, then Chrome gets no extension flags.
  assert.deepEqual(extensionSetup([], log), { args: [], preferences: null });

  // When one is configured, then Chrome loads only it and its id is allowed in incognito.
  const one = extensionSetup([first], log);
  assert.deepEqual(one.args, [`--disable-extensions-except=${first}`, `--load-extension=${first}`]);
  const [id] = Object.keys(one.preferences.extensions.settings);
  assert.match(id, /^[a-p]{32}$/);
  assert.deepEqual(one.preferences.extensions.settings[id], { incognito: true });

  // When several are configured among unusable entries, then each unusable one is logged and the rest still load;
  // a manifest the service cannot parse still loads, without the incognito grant.
  const many = extensionSetup(
    [
      null,
      "",
      "relative/ext",
      path.join(root, "missing"),
      file,
      empty,
      commented,
      array,
      comma,
      first,
      second,
    ],
    log,
  );
  assert.deepEqual(many.args, [
    `--disable-extensions-except=${commented},${array},${first},${second}`,
    `--load-extension=${commented},${array},${first},${second}`,
  ]);
  assert.equal(Object.keys(many.preferences.extensions.settings).length, 2);
  assert.deepEqual(logged, [
    "Skipping extension null from config.extensions: it is not an absolute path.",
    'Skipping extension "" from config.extensions: it is not an absolute path.',
    "Skipping extension relative/ext from config.extensions: it is not an absolute path.",
    `Skipping extension ${path.join(root, "missing")} from config.extensions: it does not exist.`,
    `Skipping extension ${file} from config.extensions: it is not a folder.`,
    `Skipping extension ${empty} from config.extensions: it has no manifest.json.`,
    `Loading extension ${commented} from config.extensions without allowing it in chat pages: the service cannot read its manifest.json as a JSON object.`,
    `Loading extension ${array} from config.extensions without allowing it in chat pages: the service cannot read its manifest.json as a JSON object.`,
    `Skipping extension ${comma} from config.extensions: Chrome cannot load a path that contains a comma.`,
  ]);

  // When only unusable entries are configured, then Chrome starts without extension flags.
  assert.deepEqual(
    extensionSetup([empty], () => {}),
    { args: [], preferences: null },
  );
});

test("leaves out, for a kept profile, extensions that could change Chrome's proxy", (context) => {
  // An extension's proxy setting outranks --proxy-server, and Chromium accepts manifests the service cannot check.
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "server-browser-extensions-")),
  );
  context.onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  const folder = (name, manifest) => {
    const directory = path.join(root, name);
    fs.mkdirSync(directory);
    fs.writeFileSync(path.join(directory, "manifest.json"), manifest);
    return directory;
  };
  const plain = folder(
    "plain",
    '{"manifest_version":3,"name":"Plain","version":"1","permissions":["storage"]}',
  );
  const proxy = folder(
    "proxy",
    '{"manifest_version":3,"name":"Proxy","version":"1","permissions":["proxy"]}',
  );
  const optional = folder(
    "optional",
    '{"manifest_version":3,"name":"Optional","version":"1","optional_permissions":["proxy"]}',
  );
  const commented = folder(
    "commented",
    '{ // a comment\n"manifest_version":3,"name":"Commented","version":"1"}',
  );
  const logged = [];

  const kept = extensionSetup(
    [plain, proxy, optional, commented],
    (message) => logged.push(message),
    { keptProfile: true },
  );
  assert.deepEqual(kept.args, [
    `--disable-extensions-except=${plain}`,
    `--load-extension=${plain}`,
  ]);
  assert.deepEqual(logged, [
    `Skipping extension ${proxy} from config.extensions: it asks for the "proxy" permission, which would take pages around the egress policy while projectProfiles is on.`,
    `Skipping extension ${optional} from config.extensions: it asks for the "proxy" permission, which would take pages around the egress policy while projectProfiles is on.`,
    `Skipping extension ${commented} from config.extensions: the service cannot read its manifest.json to check that it leaves Chrome's proxy alone, which projectProfiles needs.`,
  ]);
  // A chat's own Chrome loads them all, as before.
  assert.equal(
    extensionSetup([plain, proxy, optional, commented], () => {}).args[1].split(",").length,
    4,
  );
});

test("names an extension with a manifest key as Chromium does, with or without PEM armor", (context) => {
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "server-browser-extensions-")),
  );
  context.onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  const idFor = (name, key) => {
    const directory = path.join(root, name);
    fs.mkdirSync(directory);
    fs.writeFileSync(
      path.join(directory, "manifest.json"),
      JSON.stringify({ manifest_version: 3, name, version: "1", key }),
    );
    return Object.keys(extensionSetup([directory], assert.fail).preferences.extensions.settings);
  };
  // Chromium 156 installed the PEM-armored manifest under this id.
  assert.deepEqual(
    idFor("armored", "-----BEGIN PUBLIC KEY-----\nAQIDBAUG\n-----END PUBLIC KEY-----"),
    ["hbjcdifmdmagafnofflljehgmobnjahe"],
  );
  assert.deepEqual(idFor("bare", "AQIDBAUG"), ["hbjcdifmdmagafnofflljehgmobnjahe"]);
});

test(
  "starts Chrome without its sandbox only when asked, and says to when Chrome cannot start one",
  { skip: process.platform === "win32" && "the stand-in Chrome is a shell script" },
  async (context) => {
    // Given a stand-in Chrome that records its arguments and, unless given --no-sandbox, fails as
    // Chrome does in a container without user namespaces, with a stack trace longer than the kept tail.
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "server-browser-sandbox-")));
    context.onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
    const chrome = path.join(root, "chrome");
    fs.writeFileSync(
      chrome,
      `#!/bin/sh
[ "$1" = --version ] && exit 1
printf '%s\\n' "$@" > "$0.args"
case " $* " in
  *" --no-sandbox "*) echo 'Something else went wrong' >&2 ;;
  *) echo '[1:1:1209/120000.000000:FATAL:zygote_host_impl_linux.cc(128)] No usable sandbox! If you want to live dangerously and need an immediate workaround, you can try using --no-sandbox.' >&2
     i=0; while [ $i -lt 100 ]; do echo "#$i 0x5591c2a4b8e2 base::debug::CollectStackTrace()" >&2; i=$((i + 1)); done ;;
esac
exit 1
`,
      { mode: 0o755 },
    );
    const launch = async (options) => {
      const error = await createChromeProcess({ chromePath: chrome, ...options })
        .ensure()
        .then(
          () => null,
          (failure) => failure,
        );
      return { error, args: fs.readFileSync(`${chrome}.args`, "utf8").split("\n") };
    };

    // When the sandbox is left on, then Chrome gets no --no-sandbox, and its failure says to turn it off.
    const sandboxed = await launch({});
    assert.ok(!sandboxed.args.includes("--no-sandbox"));
    assert.ok(sandboxed.error instanceof PhraseError);
    assert.match(sandboxed.error.message, /set "noSandbox": true in config\.json/);

    // When it is turned off, then Chrome gets --no-sandbox, and another failure keeps the plain startup error.
    const unsandboxed = await launch({ noSandbox: true });
    assert.ok(unsandboxed.args.includes("--no-sandbox"));
    assert.equal(unsandboxed.error.message, "Chrome exited during startup (code 1, signal none)");
  },
);

const failure = (promise) =>
  promise.then(
    () => assert.fail("Chrome should not have started"),
    (error) => error,
  );

test(
  "launches Chrome again after a start that failed, instead of returning the same failure",
  { skip: process.platform === "win32" && "the stand-in Chrome is a shell script" },
  async (context) => {
    // Given a Chrome path that is not executable, so the first start fails.
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "server-browser-retry-")));
    context.onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
    const chrome = path.join(root, "chrome");
    fs.writeFileSync(chrome, "#!/bin/sh\nexit 1\n", { mode: 0o644 });
    const manager = createChromeProcess({ chromePath: chrome, failureHoldMs: 0 });
    const first = await failure(manager.ensure());
    assert.match(first.message, /is not an executable Chrome or Chromium binary/);

    // When the cause is fixed and Chrome is asked for again, then it is launched again,
    // and the answer is the new failure, not the first one.
    fs.chmodSync(chrome, 0o755);
    const second = await failure(manager.ensure());
    assert.notEqual(second, first);
    assert.equal(second.message, "Chrome exited during startup (code 1, signal none)");
  },
);

// A stand-in Chrome that records each start and exits at once, as a Chrome that cannot start does.
const failingChrome = (context) => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "server-browser-hold-")));
  context.onTestFinished(() => fs.rmSync(root, { recursive: true, force: true }));
  const chrome = path.join(root, "chrome");
  fs.writeFileSync(
    chrome,
    `#!/bin/sh
[ "$1" = --version ] && exit 1
echo started >> "$0.starts"
exit 1
`,
    { mode: 0o755 },
  );
  return {
    chrome,
    starts: () => fs.readFileSync(`${chrome}.starts`, "utf8").split("\n").length - 1,
  };
};

test(
  "gives a call right after a failed start the same failure, without starting Chrome again",
  { skip: process.platform === "win32" && "the stand-in Chrome is a shell script" },
  async (context) => {
    // Given a Chrome whose start failed.
    const { chrome, starts } = failingChrome(context);
    const manager = createChromeProcess({ chromePath: chrome });
    const first = await failure(manager.ensure());
    assert.equal(first.message, "Chrome exited during startup (code 1, signal none)");

    // When Chrome is asked for again at once, as an action queued behind that start does,
    // then the same failure comes back and Chrome is not started again.
    const second = await failure(manager.ensure());
    assert.equal(second, first);
    assert.equal(starts(), 1);
  },
);

test(
  "starts Chrome again for a call after the hold on a failed start is over",
  { skip: process.platform === "win32" && "the stand-in Chrome is a shell script" },
  async (context) => {
    // Given a Chrome whose start failed, and a short hold.
    const { chrome, starts } = failingChrome(context);
    const manager = createChromeProcess({ chromePath: chrome, failureHoldMs: 50 });
    const first = await failure(manager.ensure());

    // When Chrome is asked for after the hold, then it is started again and the failure is new.
    await new Promise((resolve) => setTimeout(resolve, 100));
    const second = await failure(manager.ensure());
    assert.notEqual(second, first);
    assert.equal(starts(), 2);
  },
);

test("tells branded Google Chrome, which ignores extension flags, from builds that honor them", () => {
  assert.equal(ignoresExtensionFlags("Google Chrome 156.0.8078.73 \n"), true);
  assert.equal(ignoresExtensionFlags("Google Chrome 136.0.7103.113"), false);
  assert.equal(ignoresExtensionFlags("Google Chrome for Testing 156.0.8078.4 "), false);
  assert.equal(ignoresExtensionFlags("Chromium 156.0.8078.4 snap"), false);
});
