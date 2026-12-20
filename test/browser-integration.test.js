import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { test } from "vite-plus/test";
import { WebSocket } from "ws";
import { createBrowserManager } from "../src/browser-manager.js";
import { createBrowserRuntime } from "../src/browser-runtime.js";
import {
  createChromeProcess,
  ignoresExtensionFlags,
  resolveChromePath,
} from "../src/chrome-process.js";
import { createStatusSection, treeBytes } from "../src/status-section.js";

const modifiers = Object.freeze({ alt: false, ctrl: false, meta: false, shift: false });

const listen = (server) =>
  new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });

const close = (server) => new Promise((resolve) => server.close(resolve));

const waitFor = async (predicate, timeoutMs = 5_000) => {
  const deadline = Date.now() + timeoutMs;
  while (!(await predicate())) {
    if (Date.now() > deadline) throw new Error("Timed out waiting for the condition");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const html = (body, title) => `<!doctype html>
<html><head><title>${title}</title><style>
body { margin: 0; font-family: sans-serif; min-height: 2400px; }
#surface { position: absolute; left: 10px; top: 10px; width: 130px; height: 44px; }
#name { position: absolute; left: 10px; top: 70px; }
#mark { position: absolute; left: 10px; top: 120px; }
#output { position: absolute; left: 10px; top: 180px; }
#hash { position: absolute; left: 10px; top: 230px; }
</style></head><body>${body}</body></html>`;

const startWebFixture = async () => {
  const server = http.createServer((request, response) => {
    response.setHeader("content-type", "text/html; charset=utf-8");
    if (request.url === "/selects") {
      response.setHeader(
        "content-security-policy",
        "default-src 'self'; style-src 'none'; script-src 'unsafe-inline'",
      );
      response.end(
        html(
          `
        <input id="name" aria-label="Name" value="initial">
        <select id="native"><option>One</option><option>Two</option></select>
        <select id="listbox" size="2"><option>One</option><option>Two</option></select>
        <button id="custom" role="combobox">Custom menu</button>
      `,
          "Select compatibility",
        ),
      );
      return;
    }
    if (request.url === "/form") {
      response.end(
        html(
          `
        <section id="dialog"><p>Inside the dialog</p>
          <select id="country" aria-label="Country">
            <option value="">Choose</option>
            <option value="ca">  Canada
              (CA) </option>
            <option value="us" label="United States">US</option>
            <option value="mx" disabled>Mexico</option>
            <optgroup label="Closed" disabled><option value="xx">Nowhere</option></optgroup>
            <option value="t1">Twin</option>
            <option value="t2">Twin</option>
          </select>
        </section>
        <p>Outside the dialog</p>
        <select id="many" multiple><option>A</option></select>
        <select id="long"></select>
        <button id="custom" role="combobox">Custom</button>
        <script>
          window.changes = 0;
          document.querySelector('#country').addEventListener('change', () => { window.changes += 1; });
          const long = document.querySelector('#long');
          for (let i = 0; i < 40; i += 1) long.add(new Option(i === 0 ? 'x'.repeat(100) : 'Option ' + i, String(i)));
        </script>
      `,
          "Form",
        ),
      );
      return;
    }
    if (request.url === "/splash") {
      response.end(
        html(
          `
        <h1 id="status">Loading splash</h1>
        <script>
          addEventListener('load', () => setTimeout(() => fetch('/api/chunk').then(() => {
            document.querySelector('#status').textContent = 'App ready';
          }), 300));
        </script>
      `,
          "Splash",
        ),
      );
      return;
    }
    if (request.url === "/busy") {
      response.end(
        html(
          `
        <output id="ticks">0</output>
        <script>setInterval(() => { const t = document.querySelector('#ticks'); t.textContent = String(Number(t.textContent) + 1); }, 100);</script>
      `,
          "Busy",
        ),
      );
      return;
    }
    if (request.url === "/next") {
      response.end(html('<h1>Next page</h1><a href="/">Home</a>', "Next"));
      return;
    }
    if (request.url.startsWith("/api")) {
      request.resume();
      response.setHeader("content-type", "application/json");
      response.end(JSON.stringify({ token: "abc", ok: true }));
      return;
    }
    if (request.url === "/inspect") {
      response.end(
        html(
          `
        <button id="surface" onclick="console.error('boom from page'); fetch('/api?token=secret', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: 'hunter2', name: 'ada' }) })">Run</button>
      `,
          "Inspect",
        ),
      );
      return;
    }
    if (request.url === "/menu") {
      response.end(
        html(
          `
        <div id="surface">Plain area</div>
        <div id="custom" style="position:absolute;left:10px;top:300px;width:130px;height:44px">Custom</div>
        <p id="words" style="position:absolute;left:10px;top:400px">Copy these words</p>
        <script>
          window.clicks = 0;
          window.escapes = 0;
          addEventListener('click', () => { window.clicks += 1; });
          addEventListener('keydown', (event) => { if (event.key === 'Escape') window.escapes += 1; });
          document.querySelector('#custom').addEventListener('contextmenu', (event) => {
            event.preventDefault();
            document.title = 'Custom menu';
          });
        </script>
      `,
          "Menu",
        ),
      );
      return;
    }
    if (request.url === "/tabs") {
      response.end(
        html(
          `
        <a id="surface" href="/next" target="_blank">Open next</a>
        <button id="mark" onclick="window.open('/next', 'popup')">Open popup</button>
      `,
          "Tabs",
        ),
      );
      return;
    }
    if (request.url === "/headers") {
      const sent = {
        userAgent: request.headers["user-agent"],
        hints: request.headers["sec-ch-ua"] ?? null,
      };
      response.end(html(`<pre id="headers">${JSON.stringify(sent)}</pre>`, "Headers"));
      return;
    }
    if (request.url === "/title") {
      response.end(
        html(
          '<button id="surface" onclick="document.title = \'Renamed by the page\'">Rename</button>',
          "Title before",
        ),
      );
      return;
    }
    if (request.url === "/slow") {
      response.write("<!doctype html><title>Slow</title><p>Still loading");
      const timer = setTimeout(() => response.end("</p>"), 10_000);
      response.once("close", () => clearTimeout(timer));
      return;
    }
    if (request.url === "/hang") {
      response.end(html('<button id="hang" onclick="for (;;) {}">Hang</button>', "Hang"));
      return;
    }
    if (request.url === "/copy") {
      response.end(
        html(
          `
        <input id="secret" type="password" value="hunter2">
        <div id="host"></div>
        <iframe id="frame" srcdoc="<textarea id='inner'>frame text</textarea>"></iframe>
        <script>
          document.querySelector('#host').attachShadow({ mode: 'open' }).innerHTML = '<input id="shadowed" value="shadow text">';
        </script>
      `,
          "Copy",
        ),
      );
      return;
    }
    if (request.url === "/keys") {
      response.end(
        html(
          `
        <textarea id="notes"></textarea>
        <form id="form"><input id="field" value="hello world"></form>
        <output id="submits">0</output>
        <script>
          document.querySelector('#form').addEventListener('submit', (event) => {
            event.preventDefault();
            const submits = document.querySelector('#submits');
            submits.textContent = String(Number(submits.textContent) + 1);
          });
        </script>
      `,
          "Keys",
        ),
      );
      return;
    }
    if (request.url === "/dialogs") {
      response.end(
        html(
          `
        <button id="surface" onclick="document.querySelector('#output').textContent = String(confirm('Delete the draft?'))">Delete</button>
        <button id="mark" onclick="alert('Saved'); document.querySelector('#output').textContent = 'after alert'">Save</button>
        <button id="name" onclick="document.querySelector('#output').textContent = String(prompt('Your name?', 'Ada'))">Name</button>
        <div id="output">Waiting</div>
      `,
          "Dialogs",
        ),
      );
      return;
    }
    if (request.url === "/trusted") {
      response.end(
        html(
          `
        <button id="surface" onclick="document.querySelector('#output').textContent = 'trusted ' + event.isTrusted">Trusted</button>
        <button id="mark" onclick="document.querySelector('#output').textContent = 'clicked through'">Covered</button>
        <div id="banner" style="position:absolute; left:0; top:100px; width:400px; height:80px; background:#fff">Cookie banner</div>
        <div id="output">Waiting</div>
      `,
          "Trusted",
        ),
      );
      return;
    }
    if (request.url === "/twins") {
      const nest = (inner) => `${"<div>".repeat(6)}${inner}${"</div>".repeat(6)}`;
      response.end(
        html(
          `
        ${nest(`<button onclick="document.querySelector('#output').textContent = 'Keep clicked'">Keep</button>`)}
        ${nest(`<button onclick="document.querySelector('#output').textContent = 'Delete clicked'">Delete</button>`)}
        <input class="field" aria-label="First field"><input class="field" aria-label="Second field">
        <select class="pick"><option>One</option></select><select class="pick"><option>One</option></select>
        <div id="output">Waiting</div>
      `,
          "Twins",
        ),
      );
      return;
    }
    response.end(
      html(
        `
      <button id="surface" onclick="this.textContent='Surface clicked'">Surface</button>
      <input id="name" aria-label="Name" value="initial">
      <button id="mark" onclick="document.querySelector('#output').textContent=document.querySelector('#name').value">Mark</button>
      <div id="output">Waiting</div>
      <a id="hash" href="#section">Section</a>
      <h1 id="section" style="margin-top:320px">Browser fixture</h1>
    `,
        "Fixture",
      ),
    );
  });
  const port = await listen(server);
  return { server, origin: `http://127.0.0.1:${port}` };
};

let chromePath = null;
try {
  chromePath = resolveChromePath();
} catch {}

test(
  "runs every browser action and the shared surface against real Chrome",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());

    const opened = await runtime.perform("browser.open", {
      url: `${web.origin}/`,
      viewport: "desktop",
    });
    const initial = await runtime.perform("browser.snapshot", {});
    const inspected = await runtime.perform("browser.inspect", { selector: "#name" });
    await runtime.perform("browser.type", { selector: "#name", value: "Ada", submit: false });
    await runtime.perform("browser.click", { selector: "#mark" });
    const marked = await runtime.perform("browser.snapshot", {});
    const scrolled = await runtime.perform("browser.scroll", { direction: "bottom" });
    const capture = await runtime.perform("browser.capture", { label: "fixture" });
    const resized = await runtime.perform("browser.resize", { viewport: "mobile" });
    await runtime.perform("browser.open", { url: `${web.origin}/next`, tabId: opened.tabId });
    const back = await runtime.perform("browser.back", {});
    const forward = await runtime.perform("browser.forward", {});

    assert.equal(opened.opened, true);
    assert.equal(opened.url, `${web.origin}/`);
    assert.match(initial.text, /Browser fixture/);
    assert.equal(inspected.tag, "input");
    assert.match(marked.text, /Ada/);
    assert.equal(scrolled.atBottom, true);
    assert.equal(
      Buffer.from(capture.base64, "base64").subarray(0, 8).toString("hex"),
      "89504e470d0a1a0a",
    );
    assert.deepEqual(resized.viewport, { mode: "mobile", width: 390, height: 844 });
    assert.equal(back.title, "Fixture");
    assert.equal(forward.title, "Next");

    await runtime.perform("browser.back", {});
    await runtime.perform("browser.scroll", { direction: "top" });
    const frame = await runtime.surfaceFrame({ after: 0, wait: 10_000 });
    await runtime.surfaceInput([
      { type: "pointer", action: "down", x: 30, y: 30, button: 0, buttons: 1, modifiers },
      { type: "pointer", action: "up", x: 30, y: 30, button: 0, buttons: 0, modifiers },
    ]);
    const afterPointer = await runtime.perform("browser.snapshot", {});
    const page = await runtime.ensurePage();
    const withinDocument = Promise.withResolvers();
    const stopWatchingNavigation = page.cdp.onEvent((event) => {
      if (event.sessionId === page.sessionId && event.method === "Page.navigatedWithinDocument")
        withinDocument.resolve();
    });
    await runtime.surfaceInput([
      { type: "pointer", action: "down", x: 30, y: 240, button: 0, buttons: 1, modifiers },
      { type: "pointer", action: "up", x: 30, y: 240, button: 0, buttons: 0, modifiers },
    ]);
    await withinDocument.promise;
    stopWatchingNavigation();
    assert.equal(runtime.url, `${web.origin}/#section`);
    await runtime.surfaceResize({ width: 700, height: 500 });
    const afterSurfaceResize = await runtime.perform("browser.snapshot", {});
    const filled = await runtime.perform("browser.resize", { viewport: "fill" });

    assert.equal(frame.mime, "image/jpeg");
    assert.ok(frame.bytes.length > 100);
    assert.match(afterPointer.text, /Surface clicked/);
    assert.deepEqual(afterSurfaceResize.viewport, { mode: "mobile", width: 390, height: 844 });
    assert.deepEqual(filled.viewport, { mode: "custom", width: 700, height: 500 });

    runtime.surfaceControl("user");
    await assert.rejects(runtime.perform("browser.snapshot", {}), /user controls the browser/i);
    runtime.surfaceControl("agent");
    assert.match((await runtime.perform("browser.snapshot", {})).text, /Browser fixture/);
  },
);

test(
  "clicks like a user, and refuses an element something else covers",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/trusted` });

    const clicked = await runtime.perform("browser.click", { selector: "#surface" });
    const trusted = await runtime.perform("browser.snapshot", {});
    await assert.rejects(
      runtime.perform("browser.click", { selector: "#mark" }),
      /covered by #banner \("Cookie banner"\)/,
    );
    const after = await runtime.perform("browser.snapshot", {});

    assert.equal(clicked.clicked, "#surface");
    assert.equal("x" in clicked, false);
    assert.match(trusted.text, /trusted true/);
    assert.doesNotMatch(after.text, /clicked through/);
  },
);

test(
  "acts only on the one element a selector names, and gives back that selector",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given two buttons whose six nearest levels look alike, so that a path of
    // tags re-derived from the second one also matches the first.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/twins` });
    const output = async () =>
      (await runtime.perform("browser.snapshot", { selector: "#output" })).text.trim();
    const alike = "div > div > div > div > div > button";

    // When a selector matches two elements, then the action fails and the page stays as it was.
    await assert.rejects(
      runtime.perform("browser.click", { selector: alike }),
      /2 elements match div > div > div > div > div > button/,
    );
    await assert.rejects(
      runtime.perform("browser.type", { selector: ".field", value: "Ada" }),
      /2 elements match \.field/,
    );
    await assert.rejects(
      runtime.perform("browser.select", { selector: ".pick", label: "One" }),
      /2 elements match \.pick/,
    );

    // When the agent names no element, or names one by a ref, which this browser
    // hands out none of, then nothing is clicked either.
    await assert.rejects(runtime.perform("browser.click", { ref: "e1" }), /not by ref/);
    await assert.rejects(runtime.perform("browser.click", {}), /Name the element to click/);
    await assert.rejects(
      runtime.perform("browser.click", { text: " " }),
      /Name the element to click/,
    );
    assert.equal(await output(), "Waiting");

    // When the agent clicks the second button by its selector from the snapshot,
    // then the click lands on it, and the result gives back the selector given.
    const { elements } = await runtime.perform("browser.snapshot", {});
    const keep = elements.find((element) => element.label === "Keep");
    const remove = elements.find((element) => element.label === "Delete");
    assert.notEqual(remove.selector, alike);
    assert.notEqual(remove.selector, keep.selector);
    const clicked = await runtime.perform("browser.click", { selector: remove.selector });
    assert.equal(clicked.clicked, remove.selector);
    assert.equal(clicked.label, "Delete");
    assert.equal(await output(), "Delete clicked");
    const field = 'input[aria-label="Second field"]';
    const typed = await runtime.perform("browser.type", { selector: field, value: "Ada" });
    assert.equal(typed.selector, field);
  },
);

test(
  "answers page dialogs for the agent and leaves the viewer's for the dock",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/dialogs`, viewport: "desktop" });
    const output = async () =>
      (await runtime.perform("browser.snapshot", { selector: "#output" })).text.trim();

    // An agent's alert is accepted and its confirm dismissed, and the action says so.
    const saved = await runtime.perform("browser.click", { selector: "#mark" });
    const deleted = await runtime.perform("browser.click", { selector: "#surface" });
    assert.deepEqual(saved.dialogs, [{ type: "alert", message: "Saved", answer: "accepted" }]);
    assert.deepEqual(deleted.dialogs, [
      { type: "confirm", message: "Delete the draft?", answer: "dismissed" },
    ]);
    assert.equal(await output(), "false");

    // The viewer's prompt waits for the dock, and its answer reaches the page.
    await runtime.configureViewport({ mode: "auto", source: "viewer", mobile: false });
    await runtime.surfaceResize({ width: 800, height: 600, scale: 1 });
    await runtime.surfaceFrame({ after: 0, wait: 10_000 });
    const page = await runtime.ensurePage();
    const innerWidth = async () =>
      (
        await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
          expression: "innerWidth",
          returnByValue: true,
        })
      ).result.value;
    const point = await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
      expression: 'JSON.stringify(document.querySelector("#name").getBoundingClientRect())',
      returnByValue: true,
    });
    const box = JSON.parse(point.result.value);
    const press = (action, buttons) => ({
      type: "pointer",
      action,
      x: (box.left + 5) * runtime.scale,
      y: (box.top + 5) * runtime.scale,
      button: 0,
      buttons,
      modifiers,
    });
    // The input returns once the dialog opens, since OpenChamber restarts a
    // service whose request outlives its timeout, and input it sends while the
    // dialog waits is dropped.
    await runtime.surfaceInput([press("down", 1), press("up", 0)]);
    assert.deepEqual(runtime.dialog, {
      type: "prompt",
      message: "Your name?",
      defaultPrompt: "Ada",
    });
    await runtime.surfaceInput([press("down", 1), press("up", 0)]);
    // The dock grows for the dialog and the panel shrinks; the page takes the
    // size once it is answered.
    const resized = await Promise.race([
      runtime.surfaceResize({ width: 700, height: 500, scale: 1 }).then(() => "resized"),
      new Promise((resolve) => setTimeout(resolve, 3_000, "stalled")),
    ]);
    assert.equal(resized, "resized");
    await runtime.answerDialog(true, "Grace");
    assert.equal(runtime.dialog, null);
    assert.equal(await output(), "Grace");
    await waitFor(async () => (await innerWidth()) === 700);

    // One left open is answered for the agent before its next action.
    await runtime.surfaceInput([press("down", 1), press("up", 0)]);
    assert.notEqual(runtime.dialog, null);
    const next = await runtime.perform("browser.snapshot", {});
    assert.deepEqual(next.dialogs, [
      { type: "prompt", message: "Your name?", answer: "dismissed" },
    ]);
    assert.equal(await output(), "null");
  },
);

test(
  "removes the temporary Chrome profile on shutdown",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async () => {
    const chrome = createChromeProcess({ chromePath });
    const running = await chrome.ensure();
    const profileDir = running.profileDir;

    await chrome.close();

    assert.equal(fs.existsSync(profileDir), false);
    assert.notEqual(running.process.exitCode === null && running.process.signalCode === null, true);
  },
);

// Branded Google Chrome ignores the extension flags, and chrome.exe opens a window for --version.
let extensionsSkip = chromePath ? false : "Chrome is unavailable";
if (!extensionsSkip && process.platform === "win32")
  extensionsSkip = "the Chrome build cannot be told on Windows";
if (
  !extensionsSkip &&
  ignoresExtensionFlags(
    execFileSync(chromePath, ["--version"], { encoding: "utf8", timeout: 5_000 }),
  )
) {
  extensionsSkip = "branded Google Chrome ignores extension flags";
}

test(
  "runs a configured extension in the scope's pages and skips a missing one",
  { skip: extensionsSkip },
  async (context) => {
    // Given an extension that blocks one script, and a page that loads it.
    const folder = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "server-browser-extension-")),
    );
    context.onTestFinished(() => fs.rmSync(folder, { recursive: true, force: true }));
    fs.writeFileSync(
      path.join(folder, "manifest.json"),
      JSON.stringify({
        manifest_version: 3,
        name: "Blocks blocked.js",
        version: "1",
        background: { service_worker: "background.js" },
        permissions: ["declarativeNetRequest"],
        declarative_net_request: {
          rule_resources: [{ id: "rules", enabled: true, path: "rules.json" }],
        },
      }),
    );
    fs.writeFileSync(path.join(folder, "background.js"), "");
    fs.writeFileSync(
      path.join(folder, "rules.json"),
      JSON.stringify([
        {
          id: 1,
          priority: 1,
          action: { type: "block" },
          condition: { urlFilter: "/blocked.js", resourceTypes: ["script"] },
        },
      ]),
    );
    const requested = [];
    const server = http.createServer((request, response) => {
      requested.push(request.url);
      if (request.url === "/blocked.js") {
        response.setHeader("content-type", "text/javascript");
        response.end("window.scriptRan = true;");
        return;
      }
      response.setHeader("content-type", "text/html; charset=utf-8");
      response.end(html('<script src="/blocked.js"></script>', "Extension"));
    });
    const origin = `http://127.0.0.1:${await listen(server)}`;
    context.onTestFinished(() => close(server));
    const runtime = createBrowserRuntime({
      chromePath,
      extensions: [path.join(folder, "missing"), folder],
      allowedOrigins: [origin],
    });
    context.onTestFinished(() => runtime.close());

    // When the browser starts and the extension's worker is up, and the page opens.
    const page = await runtime.ensurePage();
    await waitFor(async () =>
      (await page.cdp.send("Target.getTargets")).targetInfos.some(
        (info) => info.type === "service_worker" && info.url.endsWith("/background.js"),
      ),
    );
    await runtime.perform("browser.open", { url: `${origin}/` });
    const ran = await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
      expression: "window.scriptRan === true",
      returnByValue: true,
    });

    // Then the page loaded but its script was blocked before it reached the server.
    assert.equal(runtime.url, `${origin}/`);
    assert.equal(ran.result.value, false);
    assert.deepEqual(
      requested.filter((url) => url !== "/favicon.ico"),
      ["/"],
    );
  },
);

test(
  "presents itself as regular Chrome, which Google sign-in requires",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page that shows the headers its request came with.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());

    // When the browser opens it.
    await runtime.perform("browser.open", { url: `${web.origin}/headers` });
    const page = await runtime.ensurePage();
    const evaluate = async (expression) =>
      (
        await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
          expression,
          returnByValue: true,
        })
      ).result.value;

    // Then neither the request nor the page says the browser is headless or automated, and the client hints stay.
    const sent = JSON.parse(await evaluate('document.querySelector("#headers").textContent'));
    assert.match(sent.userAgent, / Chrome\/\d+\.0\.0\.0 /);
    assert.doesNotMatch(sent.userAgent, /Headless/);
    assert.match(sent.hints ?? "", /Chromium/);
    assert.equal(await evaluate("navigator.userAgent"), sent.userAgent);
    assert.equal(await evaluate("navigator.webdriver"), false);
  },
);

// [pid, parent, resident bytes] for every process: the working set on Windows, RSS elsewhere.
const residentTable = () => {
  if (process.platform === "win32") {
    const query =
      "Get-CimInstance Win32_Process | ForEach-Object { '{0} {1} {2}' -f $_.ProcessId,$_.ParentProcessId,$_.WorkingSetSize }";
    return execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", query], {
      encoding: "utf8",
    })
      .trim()
      .split(/\r?\n/)
      .map((line) => line.trim().split(/\s+/).map(Number));
  }
  return execFileSync("ps", ["-A", "-o", "pid=,ppid=,rss="], { encoding: "utf8" })
    .trim()
    .split("\n")
    .map((line) => {
      const [processId, parent, kib] = line.trim().split(/\s+/).map(Number);
      return [processId, parent, kib * 1024];
    });
};

test(
  "measures a real Chrome for Work Status as the system counts it, and closes it from there",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a chat's browser on a page.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const manager = createBrowserManager({
      createRuntime: () => createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] }),
    });
    context.onTestFinished(() => manager.close());
    await manager.perform("browser.open", { url: `${web.origin}/form` }, undefined, {
      directory: "/repo",
      sessionId: "ses_status",
    });
    const pid = manager.state().scopes[0].chromePid;
    const section = createStatusSection({ runtime: manager });

    // When the section reads, then its figure stays under the resident sizes of
    // the same processes added up, which count shared Chromium code once per process.
    const [chrome, browser] = (await section.view("/repo")).rows;
    const resident = new Map(
      residentTable().map(([processId, parent, bytes]) => [processId, { parent, bytes }]),
    );
    const residentTotal = treeBytes(resident, [pid]).get(pid);
    assert.equal(chrome.id, "chrome");
    assert.ok(
      chrome.content.values[0] > 0 && chrome.content.values[0] < 0.8 * residentTotal,
      `${chrome.content.values[0]} bytes counted, ${residentTotal} resident`,
    );

    // When its Close button is used, then Chrome is gone.
    await section.act(browser.actions[0].id);
    assert.deepEqual(manager.state().scopes, []);
    assert.throws(() => process.kill(pid, 0), { code: "ESRCH" });
  },
);

test(
  "stops Chrome at once on close even when its page no longer answers",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page stuck in an endless loop, with native select styles that a graceful close would try to undo there.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/hang` });
    await runtime.setNativeSelectCompatibility(true);
    const page = await runtime.ensurePage();
    void page.cdp
      .sendSession(page.sessionId, "Runtime.evaluate", {
        expression: 'document.querySelector("#hang").click()',
      })
      .catch(() => {});

    // When the runtime closes, then it finishes well inside the five seconds the host waits before killing the service.
    const started = Date.now();
    await runtime.close();
    const elapsed = Date.now() - started;
    assert.ok(elapsed < 2_500, `closing took ${elapsed} ms`);
  },
);

test(
  "reload reloads the document even when its URL contains a fragment",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/#section` });
    await runtime.perform("browser.type", {
      selector: "#name",
      value: "Before reload",
      submit: false,
    });
    await runtime.perform("browser.click", { selector: "#mark" });
    assert.match((await runtime.perform("browser.snapshot", {})).text, /Before reload/);
    await runtime.command("reload");
    const snapshotText = () =>
      runtime.perform("browser.snapshot", {}).then(
        (snapshot) => snapshot.text,
        () => "",
      );
    await waitFor(async () => /Waiting/.test(await snapshotText()));
    assert.equal(runtime.url, `${web.origin}/#section`);
    assert.doesNotMatch(await snapshotText(), /Before reload/);
  },
);

test(
  "applies and removes native select compatibility without reloading page state",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a CSP-protected page with native, listbox, and custom dropdown controls.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/selects` });
    await runtime.perform("browser.type", { selector: "#name", value: "Preserved", submit: false });
    const page = await runtime.ensurePage();
    const appearances = async () => {
      const result = await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
        expression: `JSON.stringify({
        native: getComputedStyle(document.querySelector('#native')).appearance,
        listbox: getComputedStyle(document.querySelector('#listbox')).appearance,
        custom: getComputedStyle(document.querySelector('#custom')).appearance,
        value: document.querySelector('#name').value,
      })`,
        returnByValue: true,
      });
      return JSON.parse(result.result.value);
    };
    const before = await appearances();

    // When compatibility is enabled, then only the single-choice native select opts in.
    await runtime.setNativeSelectCompatibility(true);
    const enabled = await appearances();
    assert.equal(enabled.native, "base-select");
    assert.equal(enabled.listbox, before.listbox);
    assert.equal(enabled.custom, before.custom);
    assert.equal(enabled.value, "Preserved");

    // When the page navigates and compatibility is disabled, then it follows navigation and reverses without reload.
    await runtime.command("reload");
    let afterReload = null;
    await waitFor(async () => {
      afterReload = await appearances().catch(() => null);
      return afterReload?.value === "initial" && afterReload.native === "base-select";
    });
    assert.equal(afterReload.native, "base-select");
    await runtime.perform("browser.type", {
      selector: "#name",
      value: "Still here",
      submit: false,
    });
    await runtime.setNativeSelectCompatibility(false);
    const disabled = await appearances();
    assert.equal(disabled.native, before.native);
    assert.equal(disabled.value, "Still here");
  },
);

test(
  "types editing keys, Enter, select-all, and composed characters like a local keyboard",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page with a textarea and a single-field form.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/keys` });
    const page = await runtime.ensurePage();
    const evaluate = async (expression) =>
      (
        await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
          expression,
          returnByValue: true,
        })
      ).result.value;
    const press = (key, code, pressed = {}) =>
      runtime.surfaceInput(
        ["down", "up"].map((action) => ({
          type: "key",
          action,
          key,
          code,
          modifiers: { ...modifiers, ...pressed },
        })),
      );

    // When the viewer types text, Enter, AltGr and Option characters, two shortcuts, and punctuation.
    await evaluate('document.querySelector("#notes").focus()');
    await press("a", "KeyA");
    await press("Enter", "Enter");
    await press("b", "KeyB");
    await press("@", "KeyQ", { ctrl: true, alt: true });
    await press("@", "Digit2", { alt: true });
    await press("c", "KeyC", { ctrl: true });
    await press("d", "KeyD", { alt: true });
    // Punctuation whose character codes match editing keys: '.' is Delete, "'" is ArrowRight, '!' is PageUp.
    await press(".", "Period");
    await press("-", "Minus");
    await press("'", "Quote");
    await press("!", "Digit1", { shift: true });
    await press("(", "Digit9", { shift: true });

    // Then Enter adds a line, composed characters and punctuation are typed, and shortcuts type nothing.
    assert.equal(await evaluate('document.querySelector("#notes").value'), "a\nb@@.-'!(");

    // When a German keyboard's '-', on the US Slash key, arrives with the keyCode the viewer's browser reported, and then without one.
    await evaluate(
      'window.keyCodes = []; document.addEventListener("keydown", (event) => window.keyCodes.push(event.keyCode))',
    );
    await runtime.surfaceInput(
      ["down", "up"].map((action) => ({
        type: "key",
        action,
        key: "-",
        code: "Slash",
        keyCode: 189,
        modifiers,
      })),
    );
    await press("-", "Slash");

    // Then the page sees the viewer's code, and the US code of the key without it.
    assert.equal(await evaluate("JSON.stringify(window.keyCodes)"), "[189,191]");

    // When the caret moves with End and Home, and Meta+A selects the field.
    await evaluate(
      'document.querySelector("#field").focus(); document.querySelector("#field").setSelectionRange(5, 5)',
    );
    const selection =
      'JSON.stringify([document.querySelector("#field").selectionStart, document.querySelector("#field").selectionEnd])';
    await press("End", "End");
    const afterEnd = await evaluate(selection);
    await press("Home", "Home");
    const afterHome = await evaluate(selection);
    await press("a", "KeyA", { meta: true });
    const afterSelectAll = await evaluate(selection);
    await press("Enter", "Enter");

    // Then each key runs Chrome's default action, and Enter submits the form.
    assert.equal(afterEnd, "[11,11]");
    assert.equal(afterHome, "[0,0]");
    assert.equal(afterSelectAll, "[0,11]");
    assert.equal(await evaluate('document.querySelector("#submits").textContent'), "1");
  },
);

test(
  "copies the focused selection through shadow roots and same-origin frames but never a password",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page with a password field, an open shadow root, and a same-origin frame.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/copy` });
    const page = await runtime.ensurePage();
    const select = (expression) =>
      page.cdp.sendSession(page.sessionId, "Runtime.evaluate", { expression });

    // When text is selected in each place, then only readable selections are copied.
    await select(
      'const s = document.querySelector("#host").shadowRoot.querySelector("#shadowed"); s.focus(); s.setSelectionRange(0, 6)',
    );
    assert.equal(await runtime.surfaceClipboard(), "shadow");
    await select(
      'const t = document.querySelector("#frame").contentDocument.querySelector("#inner"); t.focus(); t.setSelectionRange(0, 5)',
    );
    assert.equal(await runtime.surfaceClipboard(), "frame");
    await select('const p = document.querySelector("#secret"); p.focus(); p.select()');
    assert.equal(await runtime.surfaceClipboard(), "");
  },
);

test(
  "drags across page text to select it like a held mouse button",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page with a heading.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/next` });

    // When the viewer moves with the button held, as hosts report moves, then the text is selected.
    await runtime.surfaceInput([
      { type: "pointer", action: "down", x: 2, y: 40, button: 0, buttons: 1, modifiers },
      { type: "pointer", action: "move", x: 80, y: 40, button: -1, buttons: 1, modifiers },
      { type: "pointer", action: "move", x: 200, y: 40, button: -1, buttons: 1, modifiers },
      { type: "pointer", action: "up", x: 200, y: 40, button: 0, buttons: 0, modifiers },
    ]);
    assert.equal(await runtime.surfaceClipboard(), "Next page");

    // When the viewer double-clicks a word and triple-clicks the line, then they are selected, as hosts send no click count.
    const click = (x) => [
      { type: "pointer", action: "down", x, y: 40, button: 0, buttons: 1, modifiers },
      { type: "pointer", action: "up", x, y: 40, button: 0, buttons: 0, modifiers },
    ];
    await runtime.surfaceInput([...click(80), ...click(80)]);
    assert.equal(await runtime.surfaceClipboard(), "page");
    // A press after the double click's window starts a new count.
    await new Promise((resolve) => setTimeout(resolve, 600));
    await runtime.surfaceInput([...click(80), ...click(80), ...click(81)]);
    assert.equal((await runtime.surfaceClipboard()).trim(), "Next page");
  },
);

test(
  "replaces a scope whose Chrome stopped with a fresh browser on the next action",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a chat whose scope runs a real Chrome.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtimes = [];
    const manager = createBrowserManager({
      createRuntime: () => {
        const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
        runtimes.push(runtime);
        return runtime;
      },
    });
    context.onTestFinished(() => manager.close());
    const chat = { directory: "/repo", sessionId: "ses_crash" };
    await manager.perform("browser.open", { url: `${web.origin}/` }, undefined, chat);
    const page = await runtimes[0].ensurePage();

    // When that Chrome exits.
    await page.cdp.send("Browser.close").catch(() => {});
    await waitFor(() => manager.state().notice !== null);

    // Then the old runtime refuses work, and the chat's next action starts a new browser.
    assert.deepEqual(manager.state().scopes, []);
    await assert.rejects(
      runtimes[0].perform("browser.snapshot", {}),
      /stopped unexpectedly|closed/,
    );
    const reopened = await manager.perform(
      "browser.open",
      { url: `${web.origin}/next` },
      undefined,
      chat,
    );
    assert.equal(reopened.title, "Next");
    assert.equal(runtimes.length, 2);
  },
);

test(
  "tracks title, loading, and history for the dock, and stops a slow load",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page whose title changes when the user clicks it.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/title` });

    // When the user clicks it, then the title follows the page rather than the last agent action.
    await runtime.surfaceInput([
      { type: "pointer", action: "down", x: 30, y: 30, button: 0, buttons: 1, modifiers },
      { type: "pointer", action: "up", x: 30, y: 30, button: 0, buttons: 0, modifiers },
    ]);
    await waitFor(() => runtime.title === "Renamed by the page");

    // When the dock navigates and goes back, then history availability follows.
    await runtime.command("navigate", { url: `${web.origin}/next` });
    await waitFor(() => runtime.title === "Next" && runtime.canGoBack && !runtime.isLoading);
    assert.equal(runtime.canGoForward, false);
    await runtime.command("back");
    await waitFor(() => runtime.url === `${web.origin}/title` && runtime.canGoForward);

    // When a slow page is stopped, then loading ends without waiting for the server.
    await runtime.command("navigate", { url: `${web.origin}/slow` });
    await waitFor(() => runtime.isLoading);
    await runtime.command("stop");
    await waitFor(() => !runtime.isLoading, 2_000);

    // Then the dock still refuses anything but http(s).
    await assert.rejects(runtime.command("navigate", { url: "file:///etc/passwd" }), /http\(s\)/);
  },
);

test(
  "follows pages the site opens as tabs and returns to the opener when they close",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page with a target=_blank link and a window.open button.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/tabs` });
    const opener = runtime.tabs[0].id;
    const click = (x, y) =>
      runtime.surfaceInput([
        { type: "pointer", action: "down", x, y, button: 0, buttons: 1, modifiers },
        { type: "pointer", action: "up", x, y, button: 0, buttons: 0, modifiers },
      ]);

    // When the user follows the link, then the new page becomes the active tab, and the agent stays in its own until it names the new one.
    await click(30, 30);
    await waitFor(() => runtime.tabs.length === 2 && runtime.url === `${web.origin}/next`);
    assert.equal((await runtime.perform("browser.snapshot", {})).title, "Tabs");
    const followed = runtime.tabs.find((tab) => tab.active).id;
    assert.equal((await runtime.perform("browser.snapshot", { tabId: followed })).title, "Next");

    // When that tab closes, then its opener comes back.
    await runtime.command("tab-close", { tabId: runtime.tabs.find((tab) => tab.active).id });
    assert.deepEqual(
      runtime.tabs.map((tab) => [tab.id, tab.active]),
      [[opener, true]],
    );

    // When the page opens a window from script, then it is tracked and brought forward too.
    await click(30, 128);
    await waitFor(() => runtime.tabs.length === 2 && runtime.url === `${web.origin}/next`);

    // When the dock opens a blank tab and selects the opener again, then the viewer follows the dock, and the
    // agent, whose last tab closed, works in the newest tab it opened.
    await runtime.command("tab-new");
    assert.equal(runtime.tabs.length, 3);
    assert.equal(runtime.url, "about:blank");
    assert.equal((await runtime.perform("browser.snapshot", {})).title, "Tabs");
    await runtime.command("tab-select", { tabId: opener });
    assert.equal(runtime.url, `${web.origin}/tabs`);
  },
);

test(
  "lets the agent name tabs by id without moving the viewer off its tab",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a new browser, whose first page loads in the blank tab the viewer sees.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    const first = await runtime.perform("browser.open", { url: `${web.origin}/next` });
    const shown = first.tabId;
    assert.deepEqual(
      runtime.tabs.map((tab) => [tab.id, tab.active]),
      [[shown, true]],
    );
    const before = await runtime.surfaceFrame({ after: 0, wait: 10_000 });
    assert.ok(before, "the viewer got no frame of its page");

    // When the agent opens another page, then it gets a background tab, the viewer stays put, and actions
    // without a tab id follow the agent there.
    const opened = await runtime.perform("browser.open", { url: `${web.origin}/` });
    assert.notEqual(opened.tabId, shown);
    assert.equal(opened.title, "Fixture");
    const snapshot = await runtime.perform("browser.snapshot", {});
    assert.equal(snapshot.title, "Fixture");
    assert.deepEqual(snapshot.tabs, [
      { id: shown, title: "Next", url: `${web.origin}/next`, active: true },
      { id: opened.tabId, title: "Fixture", url: `${web.origin}/`, active: false },
    ]);

    // When actions name the background tab, then they run there, and it keeps painting so a capture cannot stall.
    const background = await runtime.agentPage(opened.tabId);
    const visibility = await background.cdp.sendSession(background.sessionId, "Runtime.evaluate", {
      expression: "document.visibilityState",
      returnByValue: true,
    });
    assert.equal(visibility.result.value, "visible");
    await runtime.perform("browser.type", {
      tabId: opened.tabId,
      selector: "#name",
      value: "from the agent",
      submit: false,
    });
    await runtime.perform("browser.click", { tabId: opened.tabId, selector: "#mark" });
    assert.match(
      (await runtime.perform("browser.snapshot", { tabId: opened.tabId })).text,
      /from the agent/,
    );
    const capture = await runtime.perform("browser.capture", { tabId: opened.tabId });
    assert.equal(capture.title, "Fixture");
    assert.ok(capture.base64.length > 100);
    await runtime.perform("browser.open", { tabId: opened.tabId, url: `${web.origin}/title` });
    await runtime.perform("browser.back", { tabId: opened.tabId });
    assert.equal(
      (await runtime.perform("browser.snapshot", { tabId: opened.tabId })).title,
      "Fixture",
    );
    assert.equal(runtime.url, `${web.origin}/next`);
    assert.equal(runtime.tabs.find((tab) => tab.active).id, shown);

    // When the agent names the viewer's tab, then its later actions without an id stay there.
    await runtime.perform("browser.snapshot", { tabId: shown });
    assert.equal((await runtime.perform("browser.snapshot", {})).title, "Next");

    // When an id is not one this browser issued, then the action is refused instead of running elsewhere.
    await assert.rejects(
      runtime.perform("browser.click", { tabId: "missing", selector: "#mark" }),
      /no tab "missing"/,
    );

    // Then the viewer's page stayed in front and kept streaming the whole time.
    const page = await runtime.ensurePage();
    const evaluate = async (expression) =>
      (
        await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
          expression,
          returnByValue: true,
        })
      ).result.value;
    assert.equal(await evaluate("document.visibilityState"), "visible");
    const next = runtime.surfaceFrame({ after: before.sequence, wait: 10_000 });
    await evaluate('document.body.style.background = "rgb(10, 120, 200)"');
    assert.ok(await next, "the viewer stopped getting frames of its page");
  },
);

test(
  "closes only the tabs the agent opened, newest first",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given the agent's first page, a tab the viewer opened and navigated, and the agent's background tab.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    const first = await runtime.perform("browser.open", { url: `${web.origin}/next` });
    await runtime.command("tab-new");
    await runtime.command("navigate", { url: `${web.origin}/title` });
    await waitFor(() => runtime.url === `${web.origin}/title` && runtime.canGoBack);
    const viewerTab = runtime.tabs.find((tab) => tab.active).id;
    const background = await runtime.perform("browser.open", { url: `${web.origin}/` });

    // When the agent names the viewer's tab or one that does not exist, then nothing closes.
    await assert.rejects(
      runtime.perform("browser.close", { tabId: viewerTab }),
      /not opened by the agent/,
    );
    await assert.rejects(
      runtime.perform("browser.close", { tabId: "missing" }),
      /no tab "missing"/,
    );
    assert.equal(runtime.tabs.length, 3);

    // When it closes without a tab id, then its newest tab goes first, then its older one.
    assert.deepEqual(await runtime.perform("browser.close", {}), {
      closed: true,
      tabId: background.tabId,
    });
    assert.deepEqual(await runtime.perform("browser.close", {}), {
      closed: true,
      tabId: first.tabId,
    });
    await assert.rejects(runtime.perform("browser.close", {}), /no tab of its own/);

    // Then the viewer's tab is the one left, still in front.
    assert.deepEqual(
      runtime.tabs.map((tab) => [tab.id, tab.active]),
      [[viewerTab, true]],
    );
  },
);

test(
  "selects native options by exact label or value and lists them in a scoped snapshot",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page with a native select inside a dialog, a multiple select, a long select, and a custom control.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/form` });
    const page = await runtime.ensurePage();
    const evaluate = async (expression) =>
      (
        await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
          expression,
          returnByValue: true,
        })
      ).result.value;

    // When the agent reads the page, then each select lists its options, capped and flagged when cut.
    const snapshot = await runtime.perform("browser.snapshot", {});
    const country = snapshot.elements.find((element) => element.selector === "#country");
    const long = snapshot.elements.find((element) => element.selector === "#long");
    assert.equal(country.multiple, false);
    assert.deepEqual(country.options.slice(1, 5), [
      { label: "Canada (CA)", value: "ca", selected: false, disabled: false },
      { label: "United States", value: "us", selected: false, disabled: false },
      { label: "Mexico", value: "mx", selected: false, disabled: true },
      { label: "Nowhere", value: "xx", selected: false, disabled: true },
    ]);
    assert.equal(country.optionsTruncated, undefined);
    assert.equal(snapshot.elements.find((element) => element.selector === "#many").multiple, true);
    assert.equal(long.options.length, 32);
    assert.equal(long.options[0].label.length, 80);
    assert.equal(long.optionsTruncated, true);

    // When the snapshot is scoped, then its text comes from that element alone.
    const scoped = await runtime.perform("browser.snapshot", { selector: "#dialog" });
    assert.match(scoped.text, /Inside the dialog/);
    assert.doesNotMatch(scoped.text, /Outside the dialog/);

    // When it selects by label and then by value, then the page sees each change.
    assert.deepEqual(
      await runtime.perform("browser.select", { selector: "#country", label: "Canada (CA)" }),
      {
        selector: "#country",
        label: "Canada (CA)",
        value: "ca",
        url: `${web.origin}/form`,
      },
    );
    assert.equal(
      (await runtime.perform("browser.select", { selector: "#country", value: "us" })).label,
      "United States",
    );
    assert.equal(await evaluate("window.changes"), 2);

    // When a request is ambiguous, disabled, missing, or for another kind of control, then the page is left as it was.
    const refusals = [
      [{ selector: "#country", label: "Twin" }, /More than one option/],
      [{ selector: "#country", value: "mx" }, /disabled/],
      [{ selector: "#country", value: "xx" }, /disabled/],
      [{ selector: "#country", label: "Atlantis" }, /No option/],
      [{ selector: "#country", label: "US", value: "us" }, /exactly one of label or value/],
      [{ selector: "#many", label: "A" }, /Multiple selects/],
      [{ selector: "#custom", label: "Custom" }, /not a native HTML select/],
    ];
    for (const [parameters, error] of refusals)
      await assert.rejects(runtime.perform("browser.select", parameters), error);
    assert.equal(await evaluate('document.querySelector("#country").value'), "us");
    assert.equal(await evaluate("window.changes"), 2);
  },
);

test(
  "reports a page as settled only once it stops changing after its load",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given an app that replaces its splash after a lazy fetch, and a page that never stops ticking.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());

    // When the agent opens the app, then the answer waits for it and a snapshot right after shows it.
    const app = await runtime.perform("browser.open", { url: `${web.origin}/splash` });
    assert.equal(app.settled, true);
    assert.match((await runtime.perform("browser.snapshot", {})).text, /App ready/);

    // When the page keeps changing, then the open gives up waiting and says it has not settled.
    const started = Date.now();
    const busy = await runtime.perform("browser.open", {
      url: `${web.origin}/busy`,
      tabId: app.tabId,
    });
    assert.equal(busy.settled, false);
    assert.ok(Date.now() - started < 8_000, `opening took ${Date.now() - started} ms`);
  },
);

test(
  "streams frames when the viewer's first frame request opens the page",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a scope with no page yet, like one opened from the dock for a chat.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());

    // When the viewer asks for a frame first and the page then loads, then frames arrive.
    const frame = runtime.surfaceFrame({ after: 0, wait: 10_000 });
    await runtime.perform("browser.open", { url: web.origin });
    assert.ok(await frame, "the stream opened with the page never delivered a frame");
  },
);

test(
  "sizes pages in CSS pixels for the viewer and keeps a chosen size fixed",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a visible scope in a panel measured at twice the CSS pixel density.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtimes = [];
    const manager = createBrowserManager({
      createRuntime: () => {
        const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
        runtimes.push(runtime);
        return runtime;
      },
    });
    context.onTestFinished(() => manager.close());
    await manager.setDevicePixelRatio(2);
    await assert.rejects(manager.surfaceResize({ width: 1400, height: 1000 }), /no browser scope/i);
    await manager.perform("browser.open", { url: `${web.origin}/` }, undefined, {
      directory: "/repo",
      sessionId: "ses_view",
    });
    const page = await runtimes[0].ensurePage();
    const innerSize = async () =>
      (
        await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
          expression: "JSON.stringify([innerWidth, innerHeight])",
          returnByValue: true,
        })
      ).result.value;

    // Then the page lays out at the panel's CSS size and renders at its ratio, on a screen of the same CSS size as before.
    assert.equal(await innerSize(), "[700,500]");
    const screen = await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
      expression: "JSON.stringify([devicePixelRatio, screen.width, screen.height])",
      returnByValue: true,
    });
    assert.equal(screen.result.value, "[2,800,600]");

    // When the dock fixes a size, then a later panel resize keeps it.
    await manager.setViewport(
      { mode: "fixed", width: 500, height: 400, mobile: false },
      manager.state().generation,
    );
    await manager.surfaceResize({ width: 1200, height: 1100 });
    assert.equal(await innerSize(), "[500,400]");
    assert.deepEqual(manager.state().scopes[0].viewport, {
      mode: "fixed",
      source: "viewer",
      width: 500,
      height: 400,
      mobile: false,
    });

    // When the dock returns to Auto, then the page follows the latest panel size again.
    await manager.setViewport({ mode: "auto", mobile: false }, manager.state().generation);
    assert.equal(await innerSize(), "[600,550]");

    // When the panel turns short, then the page keeps 480 pixels of height for OpenChamber to letterbox.
    await manager.surfaceResize({ width: 1200, height: 300 });
    assert.equal(await innerSize(), "[600,480]");
  },
);

test(
  "shows the viewer menu only for right clicks the page leaves alone",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page with history, a plain area, and an element with its own menu.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    // Viewer input goes through the manager, as the service sends it.
    let runtime;
    const manager = createBrowserManager({
      createRuntime: () =>
        (runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] })),
    });
    context.onTestFinished(() => manager.close());
    const chat = { directory: "/repo", sessionId: "ses_menu" };
    const first = await manager.perform(
      "browser.open",
      { url: `${web.origin}/next` },
      undefined,
      chat,
    );
    await manager.perform(
      "browser.open",
      { url: `${web.origin}/menu`, tabId: first.tabId },
      undefined,
      chat,
    );
    const page = await runtime.ensurePage();
    const evaluate = async (expression) =>
      (
        await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
          expression,
          returnByValue: true,
        })
      ).result.value;
    const menuShown = () => evaluate('document.querySelector("openchamber-menu") !== null');
    const pointer = (action, x, y, button, buttons) => ({
      type: "pointer",
      action,
      x,
      y,
      button,
      buttons,
      modifiers,
    });
    const rightClick = (x, y) =>
      manager.surfaceInput([pointer("down", x, y, 2, 2), pointer("up", x, y, 2, 0)]);
    const leftClick = (x, y) =>
      manager.surfaceInput([pointer("down", x, y, 0, 1), pointer("up", x, y, 0, 0)]);

    // When the page handles its own context menu, then the viewer menu stays away.
    await rightClick(30, 320);
    assert.equal(await menuShown(), false);
    assert.equal(await evaluate("document.title"), "Custom menu");

    // When the page leaves a right click alone, then the menu appears, and Escape closes it without reaching the page.
    await rightClick(30, 30);
    assert.equal(await menuShown(), true);
    await manager.surfaceInput(
      ["down", "up"].map((action) => ({
        type: "key",
        action,
        key: "Escape",
        code: "Escape",
        modifiers,
      })),
    );
    assert.equal(await menuShown(), false);
    assert.equal(await evaluate("window.escapes"), 0);

    // When the user clicks outside the menu, then it closes and the page never sees that click.
    await rightClick(30, 30);
    await leftClick(600, 500);
    assert.equal(await menuShown(), false);
    assert.equal(await evaluate("window.clicks"), 0);
    assert.equal(await evaluate("typeof window.openchamberMenu"), "undefined");

    // When Copy is chosen with text selected, then the text waits for the dock's toast.
    await evaluate('getSelection().selectAllChildren(document.querySelector("#words"))');
    await rightClick(30, 30);
    await leftClick(60, 142);
    await waitFor(() => runtime.copyRequest?.text === "Copy these words");

    // When Back is chosen, then the tab goes back.
    await rightClick(30, 30);
    await leftClick(60, 49);
    await waitFor(() => runtime.url === `${web.origin}/next`);
  },
);

test(
  "captures console and network for the inspector and runs JavaScript in the page",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a capture on a page that logs and posts when clicked.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/inspect` });
    const { captureId } = await runtime.inspectorStart();

    // When the user clicks, then the console error and the finished request are captured.
    await runtime.surfaceInput([
      { type: "pointer", action: "down", x: 30, y: 30, button: 0, buttons: 1, modifiers },
      { type: "pointer", action: "up", x: 30, y: 30, button: 0, buttons: 0, modifiers },
    ]);
    const consoleRows = [];
    const networkRows = new Map();
    let cursor = 0;
    await waitFor(() => {
      const batch = runtime.inspector.events(captureId, cursor);
      cursor = batch.cursor;
      consoleRows.push(...batch.console);
      for (const row of batch.network) networkRows.set(row.id, row);
      return (
        consoleRows.some((row) => row.text === "boom from page" && row.level === "error") &&
        [...networkRows.values()].some(
          (row) => row.url.includes("/api") && row.state === "complete",
        )
      );
    });
    const api = [...networkRows.values()].find((row) => row.url.includes("/api"));
    assert.match(api.url, /token=%5BREDACTED%5D/);
    assert.equal(runtime.problemCounts.errors, 1);

    // Then its details redact credentials in both bodies.
    const details = await runtime.inspector.request(captureId, api.id, true);
    assert.equal(details.bodyState, "available");
    assert.deepEqual(JSON.parse(details.requestBody), { password: "[REDACTED]", name: "ada" });
    assert.deepEqual(JSON.parse(details.responseBody), { token: "[REDACTED]", ok: true });

    // When JavaScript runs in the page, then promises resolve and exceptions come back as errors.
    assert.deepEqual(
      await runtime.inspector.evaluate(captureId, "await Promise.resolve(document.title)"),
      { text: "Inspect", truncated: false, isError: false },
    );
    assert.equal((await runtime.inspector.evaluate(captureId, "missingName")).isError, true);

    // When the page itself loads another document, then its problems start over, like the DevTools console.
    await runtime.inspector.evaluate(captureId, 'location.href = "/next"');
    await waitFor(() => runtime.url === `${web.origin}/next`);
    assert.deepEqual(runtime.problemCounts, { errors: 0, warnings: 0 });

    // When another tab comes forward, then this capture is gone.
    await runtime.command("tab-new");
    assert.throws(
      () => runtime.inspector.events(captureId, cursor),
      (error) => error.code === "CAPTURE_GONE",
    );
  },
);

// Width and height from the JPEG's start-of-frame segment.
const jpegSize = (bytes) => {
  for (let offset = 2; offset < bytes.length; offset += 2 + bytes.readUInt16BE(offset + 2)) {
    if (bytes[offset + 1] >= 0xc0 && bytes[offset + 1] <= 0xc2)
      return [bytes.readUInt16BE(offset + 7), bytes.readUInt16BE(offset + 5)];
  }
  return null;
};

const openSocket = (url, options) =>
  new Promise((resolve, reject) => {
    const socket = new WebSocket(url, options);
    socket.once("open", () => resolve(socket));
    socket.once("error", reject);
  });

test(
  "shows Chrome DevTools for the visible tab, reaching it only through the relay's policy",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page at a fixed mobile size in a wider panel on a 2x display.
    const web = await startWebFixture();
    context.onTestFinished(() => close(web.server));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [web.origin] });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: `${web.origin}/`, viewport: "mobile" });
    await runtime.surfaceResize({ width: 1000, height: 700, scale: 2 });
    const page = await runtime.ensurePage();
    const pageEval = async (expression) =>
      (
        await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
          expression,
          returnByValue: true,
        })
      ).result.value;

    // Then the loaded page renders at the viewer's ratio with its layout kept (a page without a
    // viewport tag lays out 980px wide on a phone), and the agent's capture stays in CSS pixels.
    let pageFrame = null;
    await waitFor(async () => {
      pageFrame =
        (await runtime.surfaceFrame({ after: pageFrame?.sequence ?? 0, wait: 2_000 })) ?? pageFrame;
      return (
        pageFrame?.width === 780 &&
        pageFrame.height === 1688 &&
        JSON.stringify(jpegSize(pageFrame.bytes)) === "[780,1688]"
      );
    }, 10_000);
    assert.equal(await pageEval("JSON.stringify([devicePixelRatio, innerWidth])"), "[2,980]");
    const capture = Buffer.from((await runtime.perform("browser.capture", {})).base64, "base64");
    assert.deepEqual([capture.readUInt32BE(16), capture.readUInt32BE(20)], [390, 844]);

    // When the dock opens DevTools, then the surface shows Chrome's frontend at the panel's size and the viewer's ratio, connected to the page.
    await runtime.command("devtools", { open: true, colorScheme: "dark" });
    assert.equal(runtime.devtoolsOpen, true);
    const frontend = await runtime.surfacePage();
    assert.notEqual(frontend.targetId, page.targetId);
    const frontendInfo = async () =>
      (await page.cdp.send("Target.getTargetInfo", { targetId: frontend.targetId })).targetInfo;
    await waitFor(async () => (await frontendInfo()).title.startsWith("DevTools - "), 15_000);
    const devtoolsFrame = await runtime.surfaceFrame({ after: pageFrame.sequence, wait: 10_000 });
    assert.deepEqual([devtoolsFrame.width, devtoolsFrame.height], [2000, 1400]);
    assert.deepEqual(jpegSize(devtoolsFrame.bytes), [2000, 1400]);

    // Then the host's frame pixels reach DevTools as CSS pixels.
    const frontendEval = async (expression) =>
      (
        await frontend.cdp.sendSession(frontend.sessionId, "Runtime.evaluate", {
          expression,
          returnByValue: true,
        })
      ).result.value;
    await frontendEval(
      'window.lastMove = null; addEventListener("mousemove", (event) => { window.lastMove = [event.clientX, event.clientY]; }, true); true',
    );
    await runtime.surfaceInput([
      { type: "pointer", action: "move", x: 400, y: 300, button: 0, buttons: 0, modifiers },
    ]);
    await waitFor(
      async () => JSON.stringify(await frontendEval("window.lastMove")) === "[200,150]",
    );

    // When the viewer right-clicks an element, then DevTools draw their own menu, which headless Chrome would not.
    const findInFrontend = (matches) => `(() => {
    const walk = (root) => {
      for (const element of root.querySelectorAll('*')) {
        if (${matches}) return element;
        const found = element.shadowRoot && walk(element.shadowRoot);
        if (found) return found;
      }
      return null;
    };
    return walk(document);
  })()`;
    let bodyRow = null;
    await waitFor(async () => {
      bodyRow = await frontendEval(
        `(() => { const tag = ${findInFrontend('element.classList.contains("webkit-html-tag-name") && element.textContent === "body"')}; const box = tag?.getBoundingClientRect(); return box ? [box.left + box.width / 2, box.top + box.height / 2] : null; })()`,
      );
      return bodyRow !== null;
    });
    await runtime.surfaceInput(
      ["down", "up"].map((action) => ({
        type: "pointer",
        action,
        x: bodyRow[0] * 2,
        y: bodyRow[1] * 2,
        button: 2,
        buttons: action === "down" ? 2 : 0,
        modifiers,
      })),
    );
    await waitFor(
      async () =>
        await frontendEval(
          `${findInFrontend('element.classList.contains("soft-context-menu")')} !== null`,
        ),
    );
    await runtime.surfaceInput(
      ["down", "up"].map((action) => ({
        type: "key",
        action,
        key: "Escape",
        code: "Escape",
        modifiers,
      })),
    );

    // When DevTools copy something, then the viewer's copy chord gets it rather than the server's clipboard.
    await frontendEval(
      'import("./core/host/host.js").then((m) => { m.InspectorFrontendHost.InspectorFrontendHostInstance.copyText("<body>copied</body>"); return true; })',
    );
    await waitFor(() => runtime.copyRequest?.text === "<body>copied</body>");
    assert.equal(await runtime.surfaceClipboard(), "<body>copied</body>");
    assert.equal(runtime.copyRequest, null);

    // Then the relay takes only the frontend, and the frontend gets only what the policy allows.
    const relayUrl = `ws://${new URL((await frontendInfo()).url).searchParams.get("ws")}`;
    await assert.rejects(openSocket(relayUrl), /401/);
    const client = await openSocket(relayUrl, { origin: "devtools://devtools" });
    context.onTestFinished(() => client.terminate());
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
      "Fixture",
    );
    assert.match((await call(2, "Browser.close")).error.message, /not available/);
    const disconnected = once(client, "close");
    client.send(
      JSON.stringify({ id: 3, method: "Page.navigate", params: { url: "file:///etc/passwd" } }),
    );
    await disconnected;

    // When the frontend opens a page, then it is closed instead of sitting in a window nobody sees.
    const stray = {
      id: null,
      created: Promise.withResolvers(),
      destroyed: Promise.withResolvers(),
    };
    const stopWatching = page.cdp.onEvent((event) => {
      const info = event.params.targetInfo;
      if (
        event.method === "Target.targetCreated" &&
        info?.type === "page" &&
        info.openerId === frontend.targetId
      ) {
        stray.id = info.targetId;
        stray.created.resolve();
      }
      if (event.method === "Target.targetDestroyed" && event.params.targetId === stray.id)
        stray.destroyed.resolve();
    });
    context.onTestFinished(stopWatching);
    await frontend.cdp.sendSession(frontend.sessionId, "Runtime.evaluate", {
      expression: 'void window.open("about:blank")',
      userGesture: true,
    });
    await stray.created.promise;
    await stray.destroyed.promise;

    // When the dock closes DevTools, then the page shows again at its own size and the frontend is gone.
    await runtime.command("devtools", { open: false });
    assert.equal(runtime.devtoolsOpen, false);
    assert.equal(
      (await runtime.surfaceFrame({ after: devtoolsFrame.sequence, wait: 10_000 })).width,
      780,
    );
    await waitFor(
      async () =>
        !(await page.cdp.send("Target.getTargets")).targetInfos.some(
          (info) => info.targetId === frontend.targetId,
        ),
    );

    // When the viewer moves to a 1x display with DevTools open, then frames come at CSS pixels, not enlarged, and the page is back at 1x.
    await runtime.command("devtools", { open: true });
    await runtime.surfaceResize({ width: 1000, height: 700, scale: 1 });
    let latest = null;
    await waitFor(async () => {
      latest =
        (await runtime.surfaceFrame({ after: latest?.sequence ?? 0, wait: 2_000 })) ?? latest;
      return latest?.width === 1000 && JSON.stringify(jpegSize(latest.bytes)) === "[1000,700]";
    }, 10_000);
    assert.equal(await pageEval("devicePixelRatio"), 1);

    // When another tab comes forward while DevTools are open, then they close.
    await runtime.command("tab-new");
    assert.equal(runtime.devtoolsOpen, false);
  },
);
