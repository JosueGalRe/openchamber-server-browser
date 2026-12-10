import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { afterAll, test } from "vite-plus/test";
import { createBasicAuthStore } from "../src/basic-auth.js";
import { createBrowserManager } from "../src/browser-manager.js";
import { createBrowserRuntime } from "../src/browser-runtime.js";
import { createChromeProcess, resolveChromePath } from "../src/chrome-process.js";
import {
  createProjectProfiles,
  profileId,
  projectRoot,
  setUpProjectProfiles,
} from "../src/project-profiles.js";
import { createStatusSection } from "../src/status-section.js";

let chromePath = null;
try {
  chromePath = resolveChromePath();
} catch {}
const needsChrome = { skip: chromePath ? false : "Chrome is unavailable" };

// Removed after every test has stopped its Chrome, which writes to its profile until it exits.
const folders = [];
afterAll(() => {
  for (const folder of folders) fs.rmSync(folder, { recursive: true, force: true });
});
const temporaryFolder = (prefix) => {
  // macOS's temporary folder is behind a symlink, and projects are compared by real path.
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  folders.push(folder);
  return folder;
};
// Windows has no modes: a folder's access is what it inherits (see docs/security.md).
const assertOwnerOnly = (folder) => {
  if (process.platform !== "win32") assert.equal(fs.statSync(folder).mode & 0o777, 0o700);
};

// A main checkout, one of its worktrees laid out as Git lays them out, and another project.
const projects = () => {
  const folder = temporaryFolder("server-browser-projects-");
  const main = path.join(folder, "app");
  const worktree = path.join(folder, "app-feature");
  const other = path.join(folder, "other");
  const worktreeGitDir = path.join(main, ".git", "worktrees", "app-feature");
  fs.mkdirSync(worktreeGitDir, { recursive: true });
  fs.writeFileSync(path.join(worktreeGitDir, "commondir"), "../..\n");
  fs.writeFileSync(path.join(worktreeGitDir, "gitdir"), `${path.join(worktree, ".git")}\n`);
  fs.mkdirSync(worktree);
  fs.writeFileSync(path.join(worktree, ".git"), `gitdir: ${worktreeGitDir}\n`);
  fs.mkdirSync(other);
  return { main, worktree, other };
};

test("shares a worktree's profile with its main checkout, and nothing else", () => {
  const { main, worktree, other } = projects();
  const submodule = path.join(main, "lib");
  fs.mkdirSync(path.join(main, ".git", "modules", "lib"), { recursive: true });
  fs.mkdirSync(submodule);
  fs.writeFileSync(path.join(submodule, ".git"), "gitdir: ../.git/modules/lib\n");
  // A folder whose .git names the worktree's Git folder, as a copied worktree's does.
  const impostor = path.join(other, "copy");
  fs.mkdirSync(impostor);
  fs.copyFileSync(path.join(worktree, ".git"), path.join(impostor, ".git"));
  // A folder that lays out a Git folder of its own, naming it back and leading to the checkout's .git.
  const crafted = path.join(other, "crafted");
  fs.mkdirSync(path.join(crafted, "g"), { recursive: true });
  fs.writeFileSync(path.join(crafted, ".git"), "gitdir: ./g\n");
  fs.writeFileSync(path.join(crafted, "g", "gitdir"), `${path.join(crafted, ".git")}\n`);
  fs.writeFileSync(path.join(crafted, "g", "commondir"), `${path.join(main, ".git")}\n`);

  assert.equal(projectRoot(main), main);
  assert.equal(projectRoot(worktree), main);
  assert.equal(projectRoot(other), other);
  assert.equal(
    projectRoot(submodule),
    submodule,
    "a submodule has no commondir, so it is a project of its own",
  );
  assert.equal(projectRoot(impostor), impostor, "the worktree's Git folder does not name it back");
  assert.equal(projectRoot(crafted), crafted, "its Git folder is not in the checkout's worktrees");
  assert.equal(projectRoot(path.join(other, "missing")), path.join(other, "missing"));
  assert.equal(profileId(worktree), profileId(main));
  assert.notEqual(profileId(other), profileId(main));
  assert.match(profileId(main), /^[0-9a-f]{32}$/);
});

test("deletes kept profiles at start once the option is off, and stays off without a data folder", async () => {
  const dataDir = temporaryFolder("server-browser-data-");
  const kept = path.join(dataDir, "profiles", "a".repeat(32));
  fs.mkdirSync(kept, { recursive: true });
  const logged = [];
  const log = (message) => logged.push(message);

  assert.equal(await setUpProjectProfiles({ config: {}, dataDir, log }), null);
  assert.equal(fs.existsSync(path.join(dataDir, "profiles")), false);
  assert.deepEqual(logged, [
    "Deleted the Chrome profiles that projectProfiles kept, since it is off.",
  ]);

  assert.equal(await setUpProjectProfiles({ config: {}, dataDir, log }), null);
  assert.equal(logged.length, 1, "nothing to delete says nothing");

  assert.equal(
    await setUpProjectProfiles({ config: { projectProfiles: true }, dataDir: undefined, log }),
    null,
  );
  assert.equal(
    await setUpProjectProfiles({
      config: { projectProfiles: true },
      dataDir: "relative/data",
      log,
    }),
    null,
  );
  assert.match(
    logged[1],
    /^projectProfiles needs the data folder OpenChamber gives its services \(OPENCHAMBER_SERVICE_DATA_DIR\)/,
  );

  const profiles = await setUpProjectProfiles({ config: { projectProfiles: true }, dataDir, log });
  assert.equal(typeof profiles.acquire, "function");
  assertOwnerOnly(path.join(dataDir, "profiles"));
});

const startSite = async (context) => {
  const server = http.createServer((request, response) => {
    response.setHeader("content-type", "text/html; charset=utf-8");
    if (request.url === "/sign-in") {
      // A sign-in as sites set it: a persistent HttpOnly cookie, and a session cookie.
      response.setHeader("set-cookie", [
        "account=ada; Max-Age=86400; Path=/; HttpOnly",
        "visit=1; Path=/",
      ]);
      response.end('<title>Signed in</title><p id="who">signed in</p>');
      return;
    }
    if (request.url === "/links") {
      response.end(
        '<title>Links</title><a id="next" href="/who" target="_blank" style="display:block;width:200px;height:40px">Next</a>',
      );
      return;
    }
    response.end(`<title>Who</title><p id="who">${request.headers.cookie ?? "signed out"}</p>`);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  context.onTestFinished(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
};

// The service's wiring with projectProfiles on.
const projectBrowsers = (root, origin) => {
  const profiles = createProjectProfiles({ root, chromePath, allowedOrigins: [origin] });
  const manager = createBrowserManager({
    createRuntime: (context) =>
      createBrowserRuntime({
        chromePath,
        allowedOrigins: [origin],
        profile: profiles.acquire(context.directory),
      }),
  });
  return { profiles, manager };
};

const chat = (directory, sessionId) => ({ directory, sessionId });
const scopeOf = (manager, context) =>
  manager
    .state()
    .scopes.find(
      (scope) => scope.sessionId === context.sessionId && scope.directory === context.directory,
    );
const signIn = (manager, origin, context) =>
  manager.perform("browser.open", { url: `${origin}/sign-in` }, undefined, context);
const whoAmI = async (manager, origin, context) => {
  await manager.perform("browser.open", { url: `${origin}/who` }, undefined, context);
  return (
    await manager.perform("browser.snapshot", { selector: "#who" }, undefined, context)
  ).text.trim();
};
const running = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

test(
  "keeps a sign-in for the project's new chats and across a restart, but not for another project",
  needsChrome,
  async (context) => {
    const origin = await startSite(context);
    const { main, worktree, other } = projects();
    const root = path.join(temporaryFolder("server-browser-data-"), "profiles");
    let { profiles, manager } = projectBrowsers(root, origin);
    context.onTestFinished(() => manager.close());

    // Given a sign-in in one chat of the project.
    const first = chat(main, "ses_first");
    await signIn(manager, origin, first);
    assert.equal(await whoAmI(manager, origin, first), "account=ada; visit=1");

    // Then a second chat of the project shares it, its Chrome, and not its tabs.
    const second = chat(main, "ses_second");
    assert.equal(await whoAmI(manager, origin, second), "account=ada; visit=1");
    const pid = scopeOf(manager, first).chromePid;
    assert.equal(scopeOf(manager, second).chromePid, pid);
    const tabIds = (current) => scopeOf(manager, current).tabs.map((tab) => tab.id);
    assert.equal(
      tabIds(first).some((id) => tabIds(second).includes(id)),
      false,
    );
    const profile = path.join(root, profileId(main));
    assertOwnerOnly(profile);

    // Closing one chat closes its tabs and leaves the other's.
    await manager.closeScope(scopeOf(manager, first).id);
    assert.equal(running(pid), true);
    assert.equal(await whoAmI(manager, origin, second), "account=ada; visit=1");

    // Closing the last chat stops the project's Chrome and keeps the profile.
    await manager.closeScope(scopeOf(manager, second).id);
    assert.equal(running(pid), false);
    assert.equal(fs.existsSync(profile), true);

    // A new chat of the project, and one in its worktree, start signed in, session cookie included.
    assert.equal(await whoAmI(manager, origin, chat(main, "ses_third")), "account=ada; visit=1");
    assert.equal(
      await whoAmI(manager, origin, chat(worktree, "ses_worktree")),
      "account=ada; visit=1",
    );
    // Another project does not.
    assert.equal(await whoAmI(manager, origin, chat(other, "ses_other")), "signed out");

    // After the service restarts, stopping the project's Chrome first as the service does, the project's next chat is still signed in.
    await profiles.close();
    await manager.close();
    ({ profiles, manager } = projectBrowsers(root, origin));
    assert.equal(
      await whoAmI(manager, origin, chat(main, "ses_after_restart")),
      "account=ada; visit=1",
    );
  },
);

test("does not keep a sign-in with projectProfiles off", needsChrome, async (context) => {
  const origin = await startSite(context);
  const { main } = projects();
  // The service's wiring with the option off, as today.
  const manager = createBrowserManager({
    createRuntime: () => createBrowserRuntime({ chromePath, allowedOrigins: [origin] }),
  });
  context.onTestFinished(() => manager.close());

  const first = chat(main, "ses_first");
  await signIn(manager, origin, first);
  assert.equal(await whoAmI(manager, origin, first), "account=ada; visit=1");
  assert.equal(
    await whoAmI(manager, origin, chat(main, "ses_second")),
    "signed out",
    "each chat has its own profile",
  );
  await manager.closeScope(scopeOf(manager, first).id);
  assert.equal(await whoAmI(manager, origin, chat(main, "ses_third")), "signed out");
});

test("forgets a project's kept profile from Work Status", needsChrome, async (context) => {
  const origin = await startSite(context);
  const { main, other } = projects();
  const root = path.join(temporaryFolder("server-browser-data-"), "profiles");
  const { profiles, manager } = projectBrowsers(root, origin);
  context.onTestFinished(() => manager.close());
  const status = createStatusSection({ runtime: manager, profiles, readMemory: async () => null });

  const first = chat(main, "ses_first");
  await signIn(manager, origin, first);
  await whoAmI(manager, origin, chat(other, "ses_other"));
  const pid = scopeOf(manager, first).chromePid;

  // Work Status in the project shows its kept profile with Forget; another project's shows its own.
  const kept = (await status.view(main, "en")).rows.find((row) => row.id === "kept-profile");
  assert.equal(kept.label, "Kept sign-ins");
  assert.equal(kept.tooltip, `Cookies, sign-ins, and site data that the browsers of ${main} keep`);
  assert.deepEqual(kept.actions, [
    {
      kind: "button",
      id: `forget-${profileId(main)}`,
      label: "Forget",
      variant: "outline",
      confirm: "Forget them?",
    },
  ]);
  assert.equal(
    (await status.view(null, "en")).rows.some((row) => row.id === "kept-profile"),
    false,
  );

  // Forget closes the project's browsers and Chrome, deletes its profile, and leaves the other project's.
  await status.act(`forget-${profileId(main)}`);
  assert.equal(scopeOf(manager, first), undefined);
  assert.equal(running(pid), false);
  assert.equal(fs.existsSync(path.join(root, profileId(main))), false);
  assert.ok(scopeOf(manager, chat(other, "ses_other")));
  assert.equal(
    (await status.view(main, "en")).rows.some((row) => row.id === "kept-profile"),
    false,
  );
  assert.equal(await whoAmI(manager, origin, chat(main, "ses_after")), "signed out");
});

// An HTTP sign-in handed over in one chat is shared as docs/security.md says:
// Chrome keeps it in the project's Chrome's memory, not on the kept profile.
test(
  "shares an HTTP sign-in handed over in one chat with the project's chats until Forget, and with no other project",
  needsChrome,
  async (context) => {
    const good = `Basic ${Buffer.from("ada:pw").toString("base64")}`;
    const server = http.createServer((request, response) => {
      response.writeHead(request.headers.authorization === good ? 200 : 401, {
        "www-authenticate": 'Basic realm="x"',
        "content-type": "text/html",
      });
      response.end(
        request.headers.authorization === good ? "<title>Granted</title>" : "<title>Denied</title>",
      );
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    context.onTestFinished(() => new Promise((resolve) => server.close(resolve)));
    const origin = `http://127.0.0.1:${server.address().port}`;
    const { main, worktree, other } = projects();
    const root = path.join(temporaryFolder("server-browser-data-"), "profiles");
    // The service's wiring with projectProfiles and the hand-over on.
    const store = createBasicAuthStore({ handover: true });
    store.setIntakeBase("http://127.0.0.1:9");
    const stores = new Map();
    const wire = () => {
      const profiles = createProjectProfiles({ root, chromePath, allowedOrigins: [origin] });
      const manager = createBrowserManager({
        createRuntime: (current) => {
          const basicAuth = store.scope();
          stores.set(current.sessionId, basicAuth);
          return createBrowserRuntime({
            chromePath,
            allowedOrigins: [origin],
            basicAuth,
            profile: profiles.acquire(current.directory),
          });
        },
      });
      return { profiles, manager };
    };
    let { profiles, manager } = wire();
    context.onTestFinished(() => manager.close());
    const open = (current) =>
      manager.perform("browser.open", { url: `${origin}/` }, undefined, current);

    // Given the user hands credentials over in one chat of the project.
    const first = chat(main, "ses_first");
    const denied = await open(first);
    assert.equal(denied.title, "Denied");
    const id = /\/basic-auth\/([\w-]{43})/.exec(denied.consoleProblems[0].message)[1];
    assert.equal(store.accept(id, { origin, username: "ada", password: "pw" }), origin);
    assert.equal((await open(first)).title, "Granted");

    // Then the project's other chats get in, its worktree's included, though the service's
    // copy stays with the chat that asked; another project's chat does not.
    const second = chat(main, "ses_second");
    assert.equal((await open(second)).title, "Granted");
    assert.equal((await open(chat(worktree, "ses_worktree"))).title, "Granted");
    assert.equal(stores.get("ses_second").lookup(origin), null);
    assert.equal((await open(chat(other, "ses_other"))).title, "Denied");

    // It outlives the chat that asked, while the project's Chrome runs.
    await manager.closeScope(scopeOf(manager, first).id);
    assert.equal(stores.get("ses_first").lookup(origin), null);
    assert.equal((await open(second)).title, "Granted");

    // Forget drops it with the project's Chrome.
    const status = createStatusSection({
      runtime: manager,
      profiles,
      readMemory: async () => null,
    });
    await status.act(`forget-${profileId(main)}`);
    assert.equal((await open(chat(main, "ses_after_forget"))).title, "Denied");

    // It never reaches the kept profile: a sign-in in a chat, then a restart, and the
    // project's next chat is asked again.
    const again = chat(main, "ses_again");
    const deniedAgain = await open(again);
    const idAgain = /\/basic-auth\/([\w-]{43})/.exec(deniedAgain.consoleProblems[0].message)[1];
    store.accept(idAgain, { origin, username: "ada", password: "pw" });
    assert.equal((await open(again)).title, "Granted");
    await profiles.close();
    await manager.close();
    ({ profiles, manager } = wire());
    assert.equal((await open(chat(main, "ses_after_restart"))).title, "Denied");
  },
);

test(
  "starts a chat that joins the project during a Forget on a new profile",
  needsChrome,
  async (context) => {
    const origin = await startSite(context);
    const { main } = projects();
    const root = path.join(temporaryFolder("server-browser-data-"), "profiles");
    const { profiles, manager } = projectBrowsers(root, origin);
    context.onTestFinished(() => manager.close());
    const first = chat(main, "ses_first");
    await signIn(manager, origin, first);
    const pid = scopeOf(manager, first).chromePid;

    // When a chat of the project starts while Forget closes the others.
    let joined = null;
    let joinedWho = Promise.resolve("");
    await profiles.forget(profileId(main), async () => {
      joined = createBrowserRuntime({
        chromePath,
        allowedOrigins: [origin],
        profile: profiles.acquire(main),
      });
      joinedWho = joined
        .perform("browser.open", { url: `${origin}/who` })
        .then(() => joined.perform("browser.snapshot", { selector: "#who" }))
        .then((snapshot) => snapshot.text.trim());
      await manager.closeScope(scopeOf(manager, first).id);
    });
    context.onTestFinished(() => joined.close());

    // Then it waits for the Forget, and starts signed out in a Chrome of its own.
    assert.equal(await joinedWho, "signed out");
    assert.equal(running(pid), false);
    assert.notEqual(joined.chromePid, pid);
  },
);

test(
  "closes a Chrome left on a kept profile when the service starts",
  needsChrome,
  async (context) => {
    const dataDir = temporaryFolder("server-browser-data-");
    const profile = path.join(dataDir, "profiles", "a".repeat(32));
    // Given a Chrome left running on a kept profile, as when the host killed the service.
    const stray = createChromeProcess({
      chromePath,
      keptProfile: profile,
      proxyServer: "127.0.0.1:9",
    });
    context.onTestFinished(() => stray.close());
    const { process: strayProcess } = await stray.ensure();
    const strayExit = new Promise((resolve) => strayProcess.once("exit", resolve));

    // When the service starts with the option off, then the Chrome closes before its profile goes.
    assert.equal(await setUpProjectProfiles({ config: {}, dataDir, log: () => {} }), null);
    await strayExit;
    assert.equal(fs.existsSync(profile), false);
  },
);

test(
  "keeps the egress policy on a project's Chrome and gives each chat the pages its tabs open",
  needsChrome,
  async (context) => {
    const origin = await startSite(context);
    // A loopback server the configuration does not allow.
    const reached = [];
    const forbidden = http.createServer((request, response) => {
      reached.push(request.url);
      response.end("private");
    });
    await new Promise((resolve) => forbidden.listen(0, "127.0.0.1", resolve));
    context.onTestFinished(() => new Promise((resolve) => forbidden.close(resolve)));
    const { main } = projects();
    const root = path.join(temporaryFolder("server-browser-data-"), "profiles");
    const { manager } = projectBrowsers(root, origin);
    context.onTestFinished(() => manager.close());

    const first = chat(main, "ses_first");
    const second = chat(main, "ses_second");
    await manager.perform(
      "browser.open",
      { url: `http://127.0.0.1:${forbidden.address().port}/secret` },
      undefined,
      first,
    );
    const blocked = await manager.perform("browser.snapshot", {}, undefined, first);
    assert.match(blocked.text, /This private address is blocked/);
    assert.deepEqual(reached, []);

    // A link the first chat's page opens in a new tab is the first chat's tab, not the second's.
    await whoAmI(manager, origin, second);
    await manager.perform("browser.open", { url: `${origin}/links` }, undefined, first);
    await manager.perform("browser.click", { selector: "#next" }, undefined, first);
    const deadline = Date.now() + 5_000;
    while (scopeOf(manager, first).tabs.length < 3 && Date.now() < deadline)
      await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(scopeOf(manager, first).tabs.length, 3);
    assert.equal(scopeOf(manager, second).tabs.length, 1);
  },
);

test(
  "opens DevTools through the relay in a shared Chrome, refuses tracing there, and takes them away with the chat",
  needsChrome,
  async (context) => {
    const origin = await startSite(context);
    const { main } = projects();
    const profiles = createProjectProfiles({
      root: path.join(temporaryFolder("server-browser-data-"), "profiles"),
      chromePath,
      allowedOrigins: [origin],
    });
    const first = createBrowserRuntime({
      chromePath,
      allowedOrigins: [origin],
      profile: profiles.acquire(main),
    });
    const second = createBrowserRuntime({
      chromePath,
      allowedOrigins: [origin],
      profile: profiles.acquire(main),
    });
    context.onTestFinished(() => Promise.all([first.close(), second.close()]));
    await first.perform("browser.open", { url: `${origin}/who` });
    await second.perform("browser.open", { url: `${origin}/who` });
    const page = await second.ensurePage();

    // When the first chat opens DevTools, then the frontend connects to its page through the relay.
    await first.command("devtools", { open: true });
    const frontend = await first.surfacePage();
    const frontendInfo = async () =>
      (await page.cdp.send("Target.getTargetInfo", { targetId: frontend.targetId })).targetInfo;
    const deadline = Date.now() + 15_000;
    while (!(await frontendInfo()).title.startsWith("DevTools - ") && Date.now() < deadline)
      await new Promise((resolve) => setTimeout(resolve, 50));
    assert.match((await frontendInfo()).title, /^DevTools - /);

    // Then the relay answers the page's domains and refuses tracing.
    const { WebSocket } = await import("ws");
    const client = new WebSocket(
      `ws://${new URL((await frontendInfo()).url).searchParams.get("ws")}`,
      { origin: "devtools://devtools" },
    );
    context.onTestFinished(() => client.terminate());
    await new Promise((resolve, reject) => client.once("open", resolve).once("error", reject));
    const replies = new Map();
    client.on("message", (data) => {
      const message = JSON.parse(data.toString());
      replies.get(message.id)?.(message);
    });
    const call = (id, method, params = {}) =>
      new Promise((resolve) => {
        replies.set(id, resolve);
        client.send(JSON.stringify({ id, method, params }));
      });
    assert.equal(
      (await call(1, "Runtime.evaluate", { expression: "document.title", returnByValue: true }))
        .result.result.value,
      "Who",
    );
    assert.match((await call(2, "Tracing.start")).error.message, /not available/);

    // When the first chat closes, then its DevTools' context goes and the second chat's page stays.
    const frontendContext = (await frontendInfo()).browserContextId;
    await first.close();
    const { browserContextIds } = await page.cdp.send("Target.getBrowserContexts");
    assert.equal(browserContextIds.includes(frontendContext), false);
    assert.equal(
      (await second.perform("browser.snapshot", { selector: "#who" })).text.trim(),
      "signed out",
    );
  },
);

test(
  "takes a kept profile back from a Chrome the service could not stop",
  needsChrome,
  async (context) => {
    const profile = path.join(temporaryFolder("server-browser-data-"), "profiles", "a".repeat(32));
    // Given a Chrome left running on the profile, as when the host killed the service.
    const stray = createChromeProcess({
      chromePath,
      keptProfile: profile,
      proxyServer: "127.0.0.1:9",
    });
    const { process: strayProcess } = await stray.ensure();
    const strayExit = new Promise((resolve) => strayProcess.once("exit", resolve));

    // When the next launch starts on it, then the stray Chrome closes and the launch succeeds.
    const next = createChromeProcess({
      chromePath,
      keptProfile: profile,
      proxyServer: "127.0.0.1:9",
    });
    context.onTestFinished(() => next.close());
    const launched = await next.ensure();
    await strayExit;
    assert.notEqual(launched.process.pid, strayProcess.pid);
    await stray.close();
    await next.close();
    assert.equal(fs.existsSync(profile), true, "a kept profile stays after Chrome stops");
  },
);
