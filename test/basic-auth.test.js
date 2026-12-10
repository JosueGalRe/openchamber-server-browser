import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { test } from "vite-plus/test";
import {
  BASIC_AUTH_PASSWORD_ENV,
  BASIC_AUTH_USERNAME_ENV,
  authNoticeText,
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
  assert.equal(store.accept(challenge.id, { username: "", password: "p" }), null);
  assert.equal(store.accept(challenge.id, { username: "ada", password: "p" }), "https://a.example");
  assert.equal(
    store.accept(challenge.id, { username: "ada", password: "p" }),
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
  store.accept(asking.challenge("https://a.example").id, { username: "ada", password: "p" });
  assert.equal(asking.lookup("https://a.example").from, "user");
  assert.equal(other.lookup("https://a.example"), null, "another chat does not get them");

  const pending = asking.challenge("https://b.example");
  asking.close();
  assert.equal(asking.lookup("https://a.example"), null);
  assert.equal(
    store.accept(pending.id, { username: "ada", password: "p" }),
    null,
    "a closed browser takes nothing",
  );
  assert.equal(asking.challenge("https://a.example"), null);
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
  assert.equal(store.accept(id, { username: "u", password: "p" }), null);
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
    /\["\/ext\/service\/main\.js","basic-auth","http:\/\/127\.0\.0\.1:9\/basic-auth\/x"\]/,
  );
  assert.match(text, new RegExp(`${BASIC_AUTH_USERNAME_ENV} and ${BASIC_AUTH_PASSWORD_ENV}`));
  assert.match(
    authNoticeText({ origin: "https://a.example", intakeUrl: null, rejected: true }),
    /refused.*config\.json/,
  );
});

const runtimeStub = { perform: async () => ({}), close: async () => {} };

test("takes credentials on the one-time route without the bearer, and from no browser", async (context) => {
  const store = createBasicAuthStore({ handover: true });
  const scope = store.scope();
  const service = createService({ runtime: runtimeStub, token: "secret-token", basicAuth: store });
  const address = await service.listen();
  context.onTestFinished(() => service.close());
  const base = `http://${address.host}:${address.port}`;
  store.setIntakeBase(base);
  const { url } = scope.challenge("https://a.example");

  const fromPage = await fetch(url, {
    method: "POST",
    headers: { origin: "https://evil.example" },
    body: '{"username":"u","password":"p"}',
  });
  assert.equal(fromPage.status, 401, "a request with Origin falls through to the bearer check");
  const unknown = await fetch(`${base}/basic-auth/${"a".repeat(43)}`, {
    method: "POST",
    body: '{"username":"u","password":"p"}',
  });
  assert.equal(unknown.status, 404);

  const code = await runBasicAuthCommand([url], {
    [BASIC_AUTH_USERNAME_ENV]: "ada",
    [BASIC_AUTH_PASSWORD_ENV]: "pw",
  });
  assert.equal(code, 0);
  assert.deepEqual(scope.lookup("https://a.example"), {
    username: "ada",
    password: "pw",
    from: "user",
  });
  assert.equal(
    await runBasicAuthCommand([url], { [BASIC_AUTH_USERNAME_ENV]: "ada" }),
    1,
    "the address was used",
  );
  assert.equal(await runBasicAuthCommand(["https://elsewhere.example/basic-auth/x"], {}), 2);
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
    store.accept(intakeId(), { username: "ada", password: "wrong" });
    const refused = await runtime.perform("browser.open", {
      url: `${origin}/`,
      tabId: denied.tabId,
    });
    assert.equal(refused.title, "Denied");
    assert.match(refused.consoleProblems?.[0]?.message ?? "", /refused/);
    assert.equal(scope.lookup(origin), null, "refused credentials are forgotten");

    store.accept(intakeId(), { username: "ada", password: "pw" });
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
