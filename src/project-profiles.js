// With projectProfiles on, each project's chats share one Chrome on a profile
// kept in the service's data folder, so sign-ins outlive chats and restarts.
// Each chat still has its own tabs (see browser-runtime.js).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { closeStrayChrome, createChromeProcess } from "./chrome-process.js";
import { domainGrants, networkGrants, originGrants } from "./config.js";
import { createPolicyProxy } from "./policy-proxy.js";

// The native call also gives a folder's name the case it has on disk, as on macOS.
const realPath = (directory) => {
  try {
    return fs.realpathSync.native(directory);
  } catch {
    return directory;
  }
};

// A worktree's .git is a file naming its Git folder, whose commondir leads to
// the main checkout's .git, so a worktree shares its checkout's profile. As
// Git lays it out, the Git folder is in that .git's worktrees and names this
// .git back, so only who can write in the checkout's .git can join its
// profile. Anything else, a submodule included, is a project of its own.
export const projectRoot = (directory) => {
  try {
    const gitFile = path.join(directory, ".git");
    const gitDir = path.resolve(
      directory,
      /^gitdir: (.+)$/m.exec(fs.readFileSync(gitFile, "utf8"))[1].trim(),
    );
    const named = path.resolve(gitDir, fs.readFileSync(path.join(gitDir, "gitdir"), "utf8").trim());
    const common = path.resolve(
      gitDir,
      fs.readFileSync(path.join(gitDir, "commondir"), "utf8").trim(),
    );
    if (
      realPath(named) === realPath(gitFile) &&
      realPath(path.dirname(gitDir)) === realPath(path.join(common, "worktrees")) &&
      path.basename(common) === ".git"
    )
      return realPath(path.dirname(common));
  } catch {}
  return realPath(directory);
};

export const profileId = (directory) =>
  crypto.createHash("sha256").update(projectRoot(directory)).digest("hex").slice(0, 32);

// Records work for a project in map, behind the work before it, so that no
// launch overlaps an older Chrome on the profile.
const settle = (map, id, work) => {
  const done = Promise.all([map.get(id), work.catch(() => {})]).then(() => {});
  map.set(id, done);
  void done.then(() => {
    if (map.get(id) === done) map.delete(id);
  });
  return work;
};

export const createProjectProfiles = ({
  root,
  chromePath = null,
  extensions = [],
  noSandbox = false,
  allowedOrigins = [],
  allowedNetworks = [],
  allowedDomains = [],
  configPath = null,
  devServers = null,
}) => {
  const grants = [
    ...originGrants(allowedOrigins),
    ...networkGrants(allowedNetworks),
    ...domainGrants(allowedDomains),
  ];
  const projects = new Map();
  let closed = false;
  // A launch waits for the project's last Chrome to stop and for a Forget.
  const closings = new Map();
  const forgetting = new Map();

  // The wait ends when the chat closes, since a Forget waits for its chats.
  const whenSettled = (id, signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(signal.reason);
      const onAbort = () => reject(signal.reason);
      signal?.addEventListener("abort", onAbort, { once: true });
      void Promise.all([forgetting.get(id), closings.get(id)]).then(() => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      });
    });

  const start = (id, entry) => {
    entry.starting ??= (async () => {
      if (closed || entry.released) throw new Error("Browser runtime is closed");
      const proxyAddress = await entry.proxy.listen();
      if (entry.released) throw new Error("Browser runtime is closed");
      const chrome = createChromeProcess({
        chromePath,
        extensions,
        noSandbox,
        keptProfile: path.join(root, id),
        proxyServer: proxyAddress,
      });
      entry.chrome = chrome;
      chrome.onExit(() => {
        if (entry.chrome !== chrome) return;
        entry.chrome = null;
        entry.starting = null;
        for (const listener of entry.exitListeners) listener();
      });
      try {
        return [proxyAddress, await chrome.ensure()];
      } catch (error) {
        if (entry.chrome === chrome) entry.chrome = null;
        throw error;
      }
    })().catch((error) => {
      entry.starting = null;
      throw error;
    });
    return entry.starting;
  };

  const shutdown = (id, entry) => {
    entry.shutdown ??= settle(
      closings,
      id,
      (async () => {
        entry.released = true;
        // Closing cancels a launch still under way.
        await entry.chrome?.close();
        await entry.starting?.catch(() => {});
        await entry.proxy.close();
      })(),
    );
    return entry.shutdown;
  };

  return {
    idOf: profileId,
    acquire(directory) {
      const id = profileId(directory);
      let entry = projects.get(id);
      if (!entry) {
        entry = {
          refs: 0,
          released: false,
          chrome: null,
          starting: null,
          exitListeners: new Set(),
          proxy: createPolicyProxy({
            grants,
            configPath,
            devServerGrants: devServers ? () => devServers.grants() : null,
          }),
        };
        projects.set(id, entry);
      }
      entry.refs += 1;
      let released = false;
      return {
        id,
        get chromePid() {
          return entry.chrome?.process?.pid ?? null;
        },
        // Resolves to [proxyAddress, Chrome's launch result], as a chat's own Chrome does.
        ensure: async (signal) => {
          await whenSettled(id, signal);
          return start(id, entry);
        },
        onExit(listener) {
          entry.exitListeners.add(listener);
          return () => entry.exitListeners.delete(listener);
        },
        // The last chat of the project stops its Chrome, which writes its cookies first.
        async release() {
          if (released) return;
          released = true;
          entry.refs -= 1;
          if (entry.refs > 0) return;
          if (projects.get(id) === entry) projects.delete(id);
          await shutdown(id, entry);
        },
      };
    },
    // The project's kept profile, if it has one on disk.
    kept(directory) {
      const id = profileId(directory);
      return fs.existsSync(path.join(root, id)) ? { id, project: projectRoot(directory) } : null;
    },
    // closeChats closes every chat of the project. A chat that starts
    // meanwhile gets a Chrome of its own once the profile is gone.
    forget(id, closeChats) {
      if (!/^[0-9a-f]{32}$/.test(id)) return Promise.reject(new Error("Invalid profile id"));
      const entry = projects.get(id);
      projects.delete(id);
      return settle(
        forgetting,
        id,
        Promise.resolve().then(async () => {
          await closeChats();
          // A chat still letting go loses the Chrome too, so nothing writes the profile back.
          if (entry) await shutdown(id, entry);
          await closings.get(id);
          // On Windows, Chrome's helper processes hold the profile's files for a moment after Chrome exits.
          await fs.promises.rm(path.join(root, id), {
            recursive: true,
            force: true,
            maxRetries: 5,
          });
        }),
      );
    },
    // Stops every project's Chrome, which the chats' own closing then finds stopped.
    async close() {
      closed = true;
      await Promise.all([
        ...[...projects].map(([id, entry]) => shutdown(id, entry)),
        ...closings.values(),
      ]);
    },
  };
};

// With the option off, profiles kept while it was on are deleted at start.
// Outside OpenChamber there is no data folder to keep them in.
export const setUpProjectProfiles = async ({
  config,
  dataDir,
  devServers = null,
  log = console.error,
}) => {
  const root =
    typeof dataDir === "string" && path.isAbsolute(dataDir) ? path.join(dataDir, "profiles") : null;
  // A Chrome left on a profile when the host killed the service would outlive its folder, or wait for its project.
  // One that a previous instance is still stopping closes here too, and that instance's own close then finds it stopped.
  const folders = root
    ? await fs.promises.readdir(root, { withFileTypes: true }).catch(() => [])
    : [];
  await Promise.all(
    folders
      .filter((entry) => entry.isDirectory())
      .map((entry) => closeStrayChrome(path.join(root, entry.name))),
  );
  if (config.projectProfiles !== true) {
    if (root && fs.existsSync(root)) {
      await fs.promises.rm(root, { recursive: true, force: true, maxRetries: 5 });
      log("Deleted the Chrome profiles that projectProfiles kept, since it is off.");
    }
    return null;
  }
  if (!root) {
    log(
      "projectProfiles needs the data folder OpenChamber gives its services (OPENCHAMBER_SERVICE_DATA_DIR); every chat gets a temporary profile instead.",
    );
    return null;
  }
  await fs.promises.mkdir(root, { recursive: true, mode: 0o700 });
  return createProjectProfiles({ ...config, root, devServers });
};
