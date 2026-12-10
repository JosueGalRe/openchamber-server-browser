import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { test } from "vite-plus/test";
import {
  authNoticeText,
  basicAuthEnv,
  createBasicAuthStore,
  parseBasicAuthEntry,
  runBasicAuthCommand,
} from "../src/basic-auth.js";
import { createBrowserRuntime } from "../src/browser-runtime.js";
import { resolveChromePath } from "../src/chrome-process.js";
import { parseConfig } from "../src/config.js";
import { createService } from "../src/service.js";

const passwordFile = (content) => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "basic-auth-test-"));
  const file = path.join(folder, "password");
  fs.writeFileSync(file, content);
  return file;
};

test("parses basicAuth entries and refuses ones without an origin, a username or an absolute password file", () => {
  const file = passwordFile("x");
  const config = parseConfig({
    basicAuth: [{ origin: "https://Intranet.example:8443/", username: "ada", passwordFile: file }],
  });
  assert.deepEqual(config.basicAuth, [
    { origin: "https://intranet.example:8443", username: "ada", passwordFile: file },
  ]);
  assert.deepEqual(parseConfig({}).basicAuth, []);
  assert.throws(() => parseConfig({ basicAuth: {} }), /must be an array/);
  assert.throws(
    () =>
      parseBasicAuthEntry(
        { origin: "https://a.example/path", username: "u", passwordFile: file },
        0,
      ),
    /origin/,
  );
  assert.throws(
    () => parseBasicAuthEntry({ origin: "https://a.example", username: "", passwordFile: file }, 0),
    /username/,
  );
  assert.throws(
    () =>
      parseBasicAuthEntry(
        { origin: "https://a.example", username: "u", passwordFile: "relative" },
        0,
      ),
    /absolute/,
  );
});

test("is on only with basicAuth entries or the hand-over in config.json", () => {
  assert.equal(parseConfig({}).basicAuthHandover, false);
  assert.equal(parseConfig({ basicAuthHandover: true }).basicAuthHandover, true);
  assert.throws(() => parseConfig({ basicAuthHandover: "yes" }), /basicAuthHandover/);
  assert.equal(createBasicAuthStore().enabled, false);
  assert.equal(createBasicAuthStore({ handover: true }).enabled, true);
  assert.equal(
    createBasicAuthStore({
      entries: [{ origin: "https://a.example", username: "u", passwordFile: passwordFile("x") }],
    }).enabled,
    true,
  );
});

test("looks up handed-over credentials before config ones, and forgets refused ones", () => {
  const file = passwordFile("from-file\r\n");
  const store = createBasicAuthStore({
    entries: [{ origin: "https://a.example", username: "cfg", passwordFile: file }],
    handover: true,
  });
  const scope = store.scope();
  assert.deepEqual(scope.lookup("https://a.example"), {
    username: "cfg",
    password: "from-file",
    from: "config",
  });
  assert.equal(scope.lookup("https://b.example"), null);
  assert.equal(
    scope.challenge("https://a.example"),
    null,
    "no intake address before the service listens",
  );
  store.setIntakeBase("http://127.0.0.1:9");
  const challenge = scope.challenge("https://a.example:443");
  assert.match(challenge.url, /^http:\/\/127\.0\.0\.1:9\/basic-auth\/[\w-]{43}$/);
  assert.equal(
    scope.challenge("https://a.example").id,
    challenge.id,
    "one open address per origin",
  );
  const a = "https://a.example";
  assert.equal(store.accept(challenge.id, { origin: a, username: "", password: "p" }), null);
  assert.equal(
    store.accept(challenge.id, { origin: "https://b.example", username: "ada", password: "p" }),
    null,
    "an address takes credentials only for its own origin",
  );
  assert.equal(store.accept(challenge.id, { username: "ada", password: "p" }), null);
  assert.equal(store.accept(challenge.id, { origin: a, username: "ada", password: "p" }), a);
  assert.equal(
    store.accept(challenge.id, { origin: a, username: "ada", password: "p" }),
    null,
    "an address works once",
  );
  assert.deepEqual(scope.lookup("https://a.example"), {
    username: "ada",
    password: "p",
    from: "user",
  });
  scope.reject("https://a.example");
  assert.equal(scope.lookup("https://a.example").from, "config");
});

test("keeps handed-over credentials in the chat that asked, and drops them when its browser closes", () => {
  const store = createBasicAuthStore({ handover: true });
  store.setIntakeBase("http://127.0.0.1:9");
  const asking = store.scope();
  const other = store.scope();
  assert.notEqual(
    asking.challenge("https://a.example").id,
    other.challenge("https://a.example").id,
    "each chat gets its own address",
  );
  store.accept(asking.challenge("https://a.example").id, {
    origin: "https://a.example",
    username: "ada",
    password: "p",
  });
  assert.equal(asking.lookup("https://a.example").from, "user");
  assert.equal(other.lookup("https://a.example"), null, "another chat does not get them");

  const pending = asking.challenge("https://b.example");
  asking.close();
  assert.equal(asking.lookup("https://a.example"), null);
  assert.equal(
    store.accept(pending.id, { origin: "https://b.example", username: "ada", password: "p" }),
    null,
    "a closed browser takes nothing",
  );
  assert.equal(asking.challenge("https://a.example"), null);
});

test("counts each chat's open addresses apart, so one chat cannot drop another's", () => {
  const store = createBasicAuthStore({ handover: true });
  store.setIntakeBase("http://127.0.0.1:9");
  const waiting = store.scope();
  const cycling = store.scope();
  const kept = waiting.challenge("https://a.example");
  const first = cycling.challenge("https://site-0.example");
  for (let index = 1; index <= 40; index += 1) cycling.challenge(`https://site-${index}.example`);
  assert.equal(
    store.accept(first.id, { origin: first.origin, username: "u", password: "p" }),
    null,
    "a chat past its limit drops its own oldest address",
  );
  assert.equal(
    store.accept(kept.id, { origin: kept.origin, username: "u", password: "p" }),
    "https://a.example",
  );
});

test("offers no intake address without the hand-over", () => {
  const store = createBasicAuthStore({
    entries: [{ origin: "https://a.example", username: "u", passwordFile: passwordFile("x") }],
  });
  store.setIntakeBase("http://127.0.0.1:9");
  assert.equal(store.scope().challenge("https://b.example"), null);
});

test("expires an unused intake address", () => {
  let time = 0;
  const store = createBasicAuthStore({ handover: true, now: () => time });
  store.setIntakeBase("http://127.0.0.1:9");
  const { id } = store.scope().challenge("https://a.example");
  time = 16 * 60_000;
  assert.equal(
    store.accept(id, { origin: "https://a.example", username: "u", password: "p" }),
    null,
  );
});

test("names the origin and the command in the notice", () => {
  const text = authNoticeText({
    origin: "https://a.example",
    intakeUrl: "http://127.0.0.1:9/basic-auth/x",
    nodePath: "node",
    entryPath: "/ext/service/main.js",
    rejected: false,
  });
  assert.match(text, /^https:\/\/a\.example asks/);
  assert.match(text, /openchamber_secret/);
  assert.match(
    text,
    /\["\/ext\/service\/main\.js","basic-auth","https:\/\/a\.example","http:\/\/127\.0\.0\.1:9\/basic-auth\/x"\]/,
  );
  const names = basicAuthEnv("https://a.example");
  assert.match(names.username, /^SERVER_BROWSER_USERNAME_[0-9A-F]{32}$/);
  assert.equal(names.password, names.username.replace("USERNAME", "PASSWORD"));
  assert.ok(names.password.length <= 64, "OpenChamber takes env names up to 64 characters");
  assert.notEqual(basicAuthEnv("https://b.example").username, names.username);
  assert.ok(text.includes(`${names.username} for the username and ${names.password}`));
  assert.match(
    authNoticeText({ origin: "https://a.example", intakeUrl: null, rejected: true }),
    /refused.*config\.json/,
  );
  assert.doesNotMatch(text, /secret\.forget/);
  assert.match(
    authNoticeText({
      origin: "https://a.example",
      intakeUrl: "http://127.0.0.1:9/basic-auth/x",
      nodePath: "node",
      entryPath: "/ext/service/main.js",
      rejected: true,
    }),
    /^https:\/\/a\.example refused .* First call openchamber_secret with action secret\.forget, .* action secret\.run: /,
    "a refused password is not handed over again from what the chat remembered",
  );
});

const runtimeStub = { perform: async () => ({}), close: async () => {} };

// What openchamber_secret runs for a notice: its args, with the fields the
// user typed or the chat remembered in the environment of the command.
const noticeCommand = (message) => {
  const [, args, username, password] =
    /args (\[.*?\]), inputs with env (\w+) for the username and (\w+) for the password/.exec(
      message,
    );
  return { args: JSON.parse(args).slice(2), env: { username, password } };
};

test("takes credentials on the one-time route without the bearer, and from no browser", async (context) => {
  const store = createBasicAuthStore({ handover: true });
  const scope = store.scope();
  const service = createService({ runtime: runtimeStub, token: "secret-token", basicAuth: store });
  const address = await service.listen();
  context.onTestFinished(() => service.close());
  const base = `http://${address.host}:${address.port}`;
  store.setIntakeBase(base);
  const a = "https://a.example";
  const names = basicAuthEnv(a);
  const { url } = scope.challenge(a);

  const fromPage = await fetch(url, {
    method: "POST",
    headers: { origin: "https://evil.example" },
    body: JSON.stringify({ origin: a, username: "u", password: "p" }),
  });
  assert.equal(fromPage.status, 401, "a request with Origin falls through to the bearer check");
  const unknown = await fetch(`${base}/basic-auth/${"a".repeat(43)}`, {
    method: "POST",
    body: JSON.stringify({ origin: a, username: "u", password: "p" }),
  });
  assert.equal(unknown.status, 404);

  const b = "https://b.example";
  const forB = basicAuthEnv(b);
  assert.equal(
    await runBasicAuthCommand([b, url], { [forB.username]: "ada", [forB.password]: "pw-b" }),
    1,
    "the command refuses an origin the address is not for",
  );
  assert.equal(scope.lookup(a), null);
  assert.equal(
    await runBasicAuthCommand([a, url], { SERVER_BROWSER_USERNAME: "ada" }),
    2,
    "the command reads only the origin's own names",
  );
  assert.equal(await runBasicAuthCommand([`${a}/`, url], { [names.username]: "ada" }), 2);

  const code = await runBasicAuthCommand([a, url], {
    [names.username]: "ada",
    [names.password]: "pw",
  });
  assert.equal(code, 0);
  assert.deepEqual(scope.lookup(a), { username: "ada", password: "pw", from: "user" });
  assert.equal(
    await runBasicAuthCommand([a, url], { [names.username]: "ada" }),
    1,
    "the address was used",
  );
  assert.equal(await runBasicAuthCommand([a, "https://elsewhere.example/basic-auth/x"], {}), 2);
});

let chromePath = null;
try {
  chromePath = resolveChromePath();
} catch {}

test(
  "answers a sign-in challenge in real Chrome, and tells the agent when it cannot",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    const expected = `Basic ${Buffer.from("ada:pw").toString("base64")}`;
    let frameOrigin = null;
    const server = http.createServer((request, response) => {
      if (request.url === "/embeds") {
        // An open page whose frame, on another origin, asks for a sign-in.
        response.writeHead(200, { "content-type": "text/html" });
        response.end(`<title>Embeds</title><iframe src="${frameOrigin}/"></iframe>`);
        return;
      }
      if (request.headers.authorization !== expected) {
        response.writeHead(401, {
          "www-authenticate": 'Basic realm="Fixture realm"',
          "content-type": "text/html",
        });
        response.end("<title>Denied</title>Denied");
        return;
      }
      if (request.url === "/data") return response.end("data-ok");
      response.writeHead(200, { "content-type": "text/html" });
      response.end(
        '<title>Granted</title><p id="p">Granted</p><script>fetch("/data").then((r) => r.text()).then((t) => { document.querySelector("#p").textContent += " " + t; })</script>',
      );
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    context.onTestFinished(() => new Promise((resolve) => server.close(resolve)));
    const origin = `http://127.0.0.1:${server.address().port}`;
    frameOrigin = `http://localhost:${server.address().port}`;

    const store = createBasicAuthStore({ handover: true });
    store.setIntakeBase("http://127.0.0.1:9");
    const scope = store.scope();
    const runtime = createBrowserRuntime({
      chromePath,
      allowedOrigins: [origin, frameOrigin],
      basicAuth: scope,
      authCommand: { nodePath: "node", entryPath: "/ext/service/main.js" },
    });
    context.onTestFinished(() => runtime.close());

    const embeds = await runtime.perform("browser.open", { url: `${origin}/embeds` });
    assert.equal(embeds.title, "Embeds");
    assert.equal(
      embeds.consoleProblems,
      undefined,
      "a frame that asks for a sign-in gets no notice",
    );

    const denied = await runtime.perform("browser.open", {
      url: `${origin}/`,
      tabId: embeds.tabId,
    });
    assert.equal(denied.title, "Denied");
    assert.equal(denied.consoleProblems?.[0]?.source, "http-auth");
    assert.match(denied.consoleProblems[0].message, /^http:\/\/127\.0\.0\.1:\d+ asks/);
    assert.doesNotMatch(
      denied.consoleProblems[0].message,
      /Fixture realm/,
      "the realm stays out of the notice",
    );
    const snapshot = await runtime.perform("browser.snapshot", { tabId: denied.tabId });
    assert.equal(
      snapshot.consoleProblems?.[0]?.source,
      "http-auth",
      "the notice survives the refusal page",
    );

    const intakeId = () =>
      /\/basic-auth\/([\w-]{43})/.exec(runtime.consoleProblems(denied.tabId)[0].message)[1];
    store.accept(intakeId(), { origin, username: "ada", password: "wrong" });
    const refused = await runtime.perform("browser.open", {
      url: `${origin}/`,
      tabId: denied.tabId,
    });
    assert.equal(refused.title, "Denied");
    assert.match(refused.consoleProblems?.[0]?.message ?? "", /refused/);
    assert.equal(
      runtime.consoleProblems(denied.tabId, "en")[0].message,
      `${origin} refused the username and password the browser had.`,
    );
    assert.equal(scope.lookup(origin), null, "refused credentials are forgotten");

    store.accept(intakeId(), { origin, username: "ada", password: "pw" });
    const granted = await runtime.perform("browser.open", {
      url: `${origin}/`,
      tabId: denied.tabId,
    });
    assert.equal(granted.title, "Granted");
    assert.equal(granted.consoleProblems, undefined);
    const after = await runtime.perform("browser.snapshot", { tabId: denied.tabId });
    assert.match(after.text, /Granted data-ok/, "the page's own requests reuse the sign-in");

    await runtime.close();
    assert.equal(scope.lookup(origin), null, "the credentials go with the browser");
  },
);

test(
  "never answers one site's challenge with the credentials the user handed over for another",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // A, the site the user signs in to, links to B, whose server also asks.
    const seenByB = [];
    let b = null;
    const signIn = (expected, seen) => (request, response) => {
      seen?.push(request.headers.authorization ?? null);
      if (request.headers.authorization !== `Basic ${Buffer.from(expected).toString("base64")}`) {
        response.writeHead(401, { "www-authenticate": 'Basic realm="x"' });
        response.end("<title>Denied</title>");
        return;
      }
      response.writeHead(200, { "content-type": "text/html" });
      response.end(`<title>Granted</title><a href="${b}/">next</a>`);
    };
    const serverA = http.createServer(signIn("ada:pw-a"));
    const serverB = http.createServer(signIn("ada:pw-b", seenByB));
    for (const server of [serverA, serverB]) {
      await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
      context.onTestFinished(() => new Promise((resolve) => server.close(resolve)));
    }
    const a = `http://127.0.0.1:${serverA.address().port}`;
    b = `http://127.0.0.1:${serverB.address().port}`;

    const store = createBasicAuthStore({ handover: true });
    const service = createService({
      runtime: runtimeStub,
      token: "secret-token",
      basicAuth: store,
    });
    const address = await service.listen();
    context.onTestFinished(() => service.close());
    store.setIntakeBase(`http://${address.host}:${address.port}`);
    const scope = store.scope();
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [a, b], basicAuth: scope });
    context.onTestFinished(() => runtime.close());

    // The user types A's credentials on the card and lets the chat remember them.
    const deniedA = await runtime.perform("browser.open", { url: `${a}/` });
    const forA = noticeCommand(deniedA.consoleProblems[0].message);
    const remembered = { [forA.env.username]: "ada", [forA.env.password]: "pw-a" };
    assert.equal(await runBasicAuthCommand(forA.args, remembered), 0);
    const grantedA = await runtime.perform("browser.open", { url: `${a}/`, tabId: deniedA.tabId });
    assert.equal(grantedA.title, "Granted");

    // B asks. Its notice names variables the chat has not remembered, so the
    // command B's notice gives, run with what the chat remembered, sends nothing.
    const deniedB = await runtime.perform("browser.open", { url: `${b}/`, tabId: deniedA.tabId });
    assert.equal(deniedB.title, "Denied");
    const forB = noticeCommand(deniedB.consoleProblems[0].message);
    assert.equal(forB.args[0], b);
    assert.notEqual(forB.env.username, forA.env.username);
    assert.notEqual(forB.env.password, forA.env.password);
    assert.equal(await runBasicAuthCommand(forB.args, remembered), 2);
    // Nor does A's command pointed at B's address: the address is for B only.
    assert.equal(await runBasicAuthCommand([a, forB.args[1]], remembered), 1);
    assert.equal(scope.lookup(b), null);

    const againB = await runtime.perform("browser.open", { url: `${b}/`, tabId: deniedA.tabId });
    assert.equal(againB.title, "Denied");
    assert.ok(
      !seenByB.includes(`Basic ${Buffer.from("ada:pw-a").toString("base64")}`),
      "B never sees A's password",
    );
  },
);

test(
  "drops the sign-in notice once the tab shows another page of the site",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    const server = http.createServer((request, response) => {
      response.writeHead(request.url === "/public" ? 200 : 401, {
        "www-authenticate": 'Basic realm="x"',
        "content-type": "text/html",
      });
      response.end(request.url === "/public" ? "<title>Public</title>" : "<title>Denied</title>");
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    context.onTestFinished(() => new Promise((resolve) => server.close(resolve)));
    const origin = `http://127.0.0.1:${server.address().port}`;
    const store = createBasicAuthStore({ handover: true });
    store.setIntakeBase("http://127.0.0.1:9");
    const runtime = createBrowserRuntime({
      chromePath,
      allowedOrigins: [origin],
      basicAuth: store.scope(),
    });
    context.onTestFinished(() => runtime.close());
    const signIn = (result) =>
      (result.consoleProblems ?? []).filter((problem) => problem.source === "http-auth");

    const denied = await runtime.perform("browser.open", { url: `${origin}/` });
    assert.equal(signIn(denied).length, 1);
    const tabId = denied.tabId;
    assert.deepEqual(
      runtime.consoleProblems(tabId, "es")[0],
      {
        level: "error",
        message: `${origin} pide un usuario y una contraseña (autenticación HTTP), y el navegador no tiene ninguno para ese sitio.`,
        source: "http-auth",
      },
      "the dock's console says what the site asked, in the viewer's language, without the agent's instructions",
    );
    const opened = await runtime.perform("browser.open", { url: `${origin}/public`, tabId });
    assert.equal(opened.title, "Public");
    assert.deepEqual(signIn(await runtime.perform("browser.snapshot", { tabId })), []);

    assert.equal(
      signIn(await runtime.perform("browser.open", { url: `${origin}/`, tabId })).length,
      1,
    );
    const back = await runtime.perform("browser.back", { tabId });
    assert.equal(back.title, "Public");
    assert.deepEqual(
      signIn(await runtime.perform("browser.snapshot", { tabId })),
      [],
      "a navigation the agent did not open drops it too",
    );
  },
);
