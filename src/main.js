import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  OPENCHAMBER_HOST_CALLBACK_URL_ENV,
  OPENCHAMBER_SERVICE_DATA_DIR,
  createServiceHost,
} from "@openchamber/sdk";
import { createBasicAuthStore, runBasicAuthCommand } from "./basic-auth.js";
import { createBrowserManager } from "./browser-manager.js";
import { createBrowserRuntime } from "./browser-runtime.js";
import { removeAbandonedProfiles } from "./chrome-process.js";
import { loadConfig } from "./config.js";
import { createDevServerScanner } from "./dev-servers.js";
import { setUpProjectProfiles } from "./project-profiles.js";
import { createService } from "./service.js";
import { createSessionMarks } from "./session-marks.js";

const readPort = (value) => {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("OPENCHAMBER_SERVICE_PORT must be an integer from 1 to 65535");
  }
  return port;
};

export { createBrowserManager, createBrowserRuntime, createService };

export const startService = async ({ env = process.env, configPath, runtime } = {}) => {
  const token = env.OPENCHAMBER_SERVICE_TOKEN;
  if (typeof token !== "string" || token.length === 0) {
    throw new Error("OPENCHAMBER_SERVICE_TOKEN is required");
  }
  const config = loadConfig({ entryUrl: import.meta.url, configPath });
  if (!runtime) await removeAbandonedProfiles();
  // One scanner serves every scope; it caches the listener table briefly.
  const devServers = config.discoverDevServers ? createDevServerScanner() : null;
  // Outside OpenChamber, as in tests, there is no host to call back.
  const marks = env[OPENCHAMBER_HOST_CALLBACK_URL_ENV]
    ? createSessionMarks({ host: createServiceHost({ env }) })
    : null;
  const profiles = await setUpProjectProfiles({
    config,
    dataDir: env[OPENCHAMBER_SERVICE_DATA_DIR],
    devServers,
  });
  // The intake route and config.json's credentials are shared; credentials the
  // user hands over belong to the scope whose page asked, and go when it closes.
  // Without either in config.json, no tab pauses its documents for it.
  const basicAuth = createBasicAuthStore({
    entries: config.basicAuth,
    handover: config.basicAuthHandover,
  });
  // A desktop host runs the service with its own Electron binary, which would
  // start the app instead of the command; plain `node` is the fallback.
  const nodePath = /^node(\.exe)?$/i.test(path.basename(process.execPath))
    ? process.execPath
    : "node";
  const authCommand = { nodePath, entryPath: fileURLToPath(import.meta.url) };
  const auth = () => ({ basicAuth: basicAuth.enabled ? basicAuth.scope() : null, authCommand });
  const browserRuntime =
    runtime ??
    createBrowserManager({
      createRuntime: profiles
        ? (context) =>
            createBrowserRuntime({
              ...config,
              devServers,
              ...auth(),
              profile: profiles.acquire(context.directory),
            })
        : () => createBrowserRuntime({ ...config, devServers, ...auth() }),
      ...(marks ? { onSessionsChanged: (sessionIds) => marks.sync(sessionIds) } : {}),
      ...(config.idleMinutes ? { idleMs: config.idleMinutes * 60_000 } : {}),
      ...(config.maxScopes ? { maxScopes: config.maxScopes } : {}),
    });
  const service = createService({
    runtime: browserRuntime,
    token,
    port: readPort(env.OPENCHAMBER_SERVICE_PORT),
    profiles,
    // The intake route exists only while the hand-over is on.
    basicAuth: config.basicAuthHandover ? basicAuth : null,
  });
  const address = await service.listen();
  if (address) basicAuth.setIntakeBase(`http://${address.host}:${address.port}`);
  return service;
};

// Windows paths differ in case (`c:` and `C:`) and in 8.3 short names, so the
// two sides are compared by their real paths, and case-blind there.
const real = (value) => {
  try {
    return fs.realpathSync.native(value);
  } catch {
    return path.resolve(value);
  }
};
const samePath = (left, right) => {
  const [a, b] = [real(left), real(right)];
  return process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
};

const isMain =
  Boolean(process.argv[1]) && samePath(process.argv[1], fileURLToPath(import.meta.url));

if (isMain && process.argv[2] === "basic-auth") {
  void runBasicAuthCommand(process.argv.slice(3)).then((code) => {
    process.exitCode = code;
  });
} else if (isMain) {
  startService()
    .then((service) => {
      let stopping = false;
      const stop = () => {
        if (stopping) return;
        stopping = true;
        void service.close().finally(() => process.exit(0));
      };
      process.once("SIGINT", stop);
      process.once("SIGTERM", stop);
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
