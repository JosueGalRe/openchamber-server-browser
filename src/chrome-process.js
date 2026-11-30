import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { connectCdp } from './cdp-client.js';

const MINIMUM_CHROME_MAJOR_VERSION = 109;
const SYSTEM_NAMES = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
// The platform part of Chrome's reduced User-Agent is frozen per OS.
const USER_AGENT_PLATFORMS = Object.freeze({
  darwin: 'Macintosh; Intel Mac OS X 10_15_7',
  linux: 'X11; Linux x86_64',
  win32: 'Windows NT 10.0; Win64; x64',
});
const VERSION_RESOURCE_KEY = Buffer.from('VS_VERSION_INFO\0', 'utf16le');
const FIXED_FILE_INFO_SIGNATURE = 0xfeef04bd;

const executable = (candidate) => {
  try {
    fs.accessSync(candidate, process.platform === 'win32' ? fs.constants.F_OK : fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
};

const systemCandidates = () => {
  if (process.platform === 'darwin') {
    return ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  }
  if (process.platform === 'win32') {
    const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
    return roots.map((root) => path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  }
  const entries = String(process.env.PATH || '').split(path.delimiter).filter(Boolean);
  return [...entries, '/usr/bin', '/usr/sbin', '/usr/local/bin', '/snap/bin']
    .flatMap((entry) => SYSTEM_NAMES.map((name) => path.join(entry, name)));
};

export const resolveChromePath = (configuredPath) => {
  if (configuredPath) {
    if (executable(configuredPath)) return configuredPath;
    throw new Error(`config.chromePath is not an executable Chrome or Chromium binary: ${configuredPath}`);
  }
  const discovered = systemCandidates().find(executable);
  if (discovered) return discovered;
  throw new Error('Chrome or Chromium was not found. Set chromePath in config.json.');
};

const parseEndpoint = (contents) => {
  const [portLine, socketPath] = contents.split(/\r?\n/);
  const port = Number.parseInt(portLine?.trim() || '', 10);
  const suffix = socketPath?.trim() || '';
  if (!Number.isInteger(port) || !suffix.startsWith('/devtools/browser/')) return null;
  return `ws://127.0.0.1:${port}${suffix}`;
};

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// Headless Chrome calls itself HeadlessChrome, and Google then refuses sign-in
// ("This browser or app may not be secure"). The flag, unlike a per-page
// override, also covers popups and workers and keeps the Sec-CH-UA hints.
// In a VS_VERSIONINFO resource, VS_FIXEDFILEINFO starts 34 bytes after the key,
// and the major version is the high word of its dwFileVersionMS.
export const windowsChromeMajor = (image) => {
  for (let key = image.indexOf(VERSION_RESOURCE_KEY); key >= 0; key = image.indexOf(VERSION_RESOURCE_KEY, key + 1)) {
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
  if (process.platform === 'win32') return windowsChromeMajor(await fs.promises.readFile(binary));
  const { stdout } = await promisify(execFile)(binary, ['--version'], { timeout: 5_000 });
  return Number.parseInt(stdout.match(/(\d+)\.\d+\.\d+\.\d+/)?.[1] ?? '', 10);
};

const userAgentArgs = async (binary) => {
  const platform = USER_AGENT_PLATFORMS[process.platform];
  if (!platform) return [];
  try {
    const major = await chromeMajorVersion(binary);
    // Also rejects a launcher shim's own version standing in for Chrome's.
    if (!(major >= MINIMUM_CHROME_MAJOR_VERSION)) return [];
    return [`--user-agent=Mozilla/5.0 (${platform}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`];
  } catch {
    return [];
  }
};

const probeVersion = async (endpoint) => {
  const cdp = await connectCdp(endpoint, { commandTimeoutMs: 5_000 });
  try {
    const version = await cdp.send('Browser.getVersion');
    const match = `${version.product ?? ''} ${version.userAgent ?? ''}`.match(/(?:Chrome|Chromium)\/(\d+)/i);
    if (!match) throw new Error('Chrome returned no recognizable major version');
    const major = Number.parseInt(match[1], 10);
    if (major < MINIMUM_CHROME_MAJOR_VERSION) {
      throw new Error(`Chrome ${MINIMUM_CHROME_MAJOR_VERSION}+ is required, but Chrome ${major} was found`);
    }
    return { ...version, major };
  } finally {
    cdp.close();
  }
};

export const createChromeProcess = ({ chromePath = null, startupTimeoutMs = 15_000, profileDir: persistentProfileDir = null, proxyServer = null } = {}) => {
  let launchPromise = null;
  let child = null;
  let profileDir = null;
  let result = null;
  let closed = false;
  const exitListeners = new Set();

  const removeProfile = async () => {
    if (!profileDir) return;
    const directory = profileDir;
    profileDir = null;
    if (!persistentProfileDir) await fs.promises.rm(directory, { recursive: true, force: true });
  };

  const killChild = () => {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    if (process.platform !== 'win32' && Number.isInteger(child.pid)) {
      try { process.kill(-child.pid, 'SIGKILL'); } catch {}
    }
    try { child.kill('SIGKILL'); } catch {}
  };

  const waitForExit = (processToWait) => {
    if (!processToWait?.pid || processToWait.exitCode !== null || processToWait.signalCode !== null) return Promise.resolve();
    return new Promise((resolve) => processToWait.once('exit', resolve));
  };

  const launch = async () => {
    const binary = resolveChromePath(chromePath);
    if (persistentProfileDir) {
      profileDir = path.resolve(persistentProfileDir);
      await fs.promises.mkdir(profileDir, { recursive: true, mode: 0o700 });
      const stat = await fs.promises.lstat(profileDir);
      if (!stat.isDirectory() || stat.isSymbolicLink() || (process.getuid && stat.uid !== process.getuid())) {
        throw new Error('Unsafe persistent Chrome profile directory');
      }
      await fs.promises.chmod(profileDir, 0o700);
    } else {
      profileDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'openchamber-server-browser-'));
      await fs.promises.chmod(profileDir, 0o700);
    }
    // Persistent Chrome profiles can contain a DevToolsActivePort left behind
    // by an abruptly stopped browser. It MUST NOT be mistaken for the endpoint
    // of the Chrome we are about to launch.
    const activePortPath = path.join(profileDir, 'DevToolsActivePort');
    if (persistentProfileDir) {
      let oldEndpoint = null;
      try { oldEndpoint = parseEndpoint(await fs.promises.readFile(activePortPath, 'utf8')); } catch {}
      if (oldEndpoint) {
        let activeCdp = null;
        try {
          activeCdp = await connectCdp(oldEndpoint, { handshakeTimeoutMs: 1200 });
        } catch {
          // An unreachable endpoint is stale; Chrome itself still enforces
          // single-instance profile locking when another instance is starting.
        }
        if (activeCdp) {
          activeCdp.close();
          throw new Error('Chrome profile is already in use by another browser process');
        }
      }
      await fs.promises.rm(activePortPath, { force: true });
    }
    const userAgent = await userAgentArgs(binary);
    if (closed) throw new Error('Chrome launch was cancelled');
    child = spawn(binary, [
      '--headless=new',
      // Headless mode sets navigator.webdriver, which Google sign-in also refuses.
      '--disable-blink-features=AutomationControlled',
      ...userAgent,
      '--webrtc-ip-handling-policy=disable_non_proxied_udp',
      '--remote-debugging-port=0',
      '--remote-debugging-address=127.0.0.1',
      `--user-data-dir=${profileDir}`,
      ...(proxyServer ? [`--proxy-server=http://${proxyServer}`, '--proxy-bypass-list=<-loopback>'] : []),
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-sync',
      '--password-store=basic',
      'about:blank',
    ], {
      env: { ...process.env },
      stdio: ['ignore', 'ignore', 'ignore'],
      detached: process.platform !== 'win32',
      windowsHide: true,
    });
    let exitError = null;
    child.once('error', (error) => { exitError = new Error(`Chrome failed to spawn: ${error.message}`); });
    child.once('exit', (code, signal) => {
      if (closed) return;
      const detail = `code=${code ?? 'null'}, signal=${signal ?? 'none'}`;
      if (!result) {
        exitError = new Error(`Chrome exited during startup (${detail})`);
      } else {
        // No URL, credential, cookie or profile path is written to logs.
        console.warn(`[server-browser] Chrome stopped unexpectedly (${detail}); recreating on next browser action`);
        result = null;
        launchPromise = null;
        for (const listener of exitListeners) listener({ code, signal });
      }
    });

    const deadline = Date.now() + startupTimeoutMs;
    let endpoint = null;
    while (!endpoint && Date.now() < deadline) {
      if (closed) throw new Error('Chrome launch was cancelled');
      if (exitError) throw exitError;
      try {
        endpoint = parseEndpoint(await fs.promises.readFile(activePortPath, 'utf8'));
      } catch {}
      if (!endpoint) await wait(40);
    }
    if (!endpoint) throw new Error('Timed out waiting for Chrome DevTools readiness');
    const version = await probeVersion(endpoint);
    if (closed) throw new Error('Chrome launch was cancelled');
    if (exitError || child.exitCode !== null || child.signalCode) {
      throw exitError ?? new Error('Chrome exited before startup finished');
    }
    result = { endpoint, version, process: child, profileDir };
    return result;
  };

  return {
    ensure() {
      if (closed) return Promise.reject(new Error('Chrome process manager is closed'));
      if (result) return Promise.resolve(result);
      if (!launchPromise) {
        launchPromise = launch().catch(async (error) => {
          killChild();
          // A failed launch must not pin a rejected promise forever: a later
          // browser action can retry without restarting the OpenChamber host.
          launchPromise = null;
          result = null;
          await removeProfile();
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
      if (persistentProfileDir && result?.endpoint && processToWait) {
        // Give Chrome time to flush its persistent cookies and storage.
        let control;
        try {
          control = await connectCdp(result.endpoint, { commandTimeoutMs: 1500, handshakeTimeoutMs: 1500 });
          await Promise.race([
            control.send('Browser.close').catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ]);
          await Promise.race([
            exited,
            new Promise((resolve) => setTimeout(resolve, 1500)),
          ]);
        } catch {
          // Unresponsive Chrome still has to be terminated within the host deadline.
        } finally {
          control?.close();
        }
      }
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
