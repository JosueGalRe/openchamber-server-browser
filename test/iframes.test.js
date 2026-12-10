import assert from "node:assert/strict";
import http from "node:http";
import { test } from "vite-plus/test";
import { createBrowserRuntime } from "../src/browser-runtime.js";
import { resolveChromePath } from "../src/chrome-process.js";
import { frameKey, frameSelector, parseFrameSelector } from "../src/iframes.js";

let chromePath = null;
try {
  chromePath = resolveChromePath();
} catch {}

const html = (body, title) =>
  `<!doctype html><html><head><title>${title}</title></head><body>${body}</body></html>`;

const listen = (handler) =>
  new Promise((resolve) => {
    const server = http.createServer((request, response) => {
      response.setHeader("content-type", "text/html; charset=utf-8");
      handler(request, response);
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });

const close = (server) => new Promise((resolve) => server.close(() => resolve()));

// A top page on 127.0.0.1 embeds a sign-in form from localhost, a different
// site, which embeds a page back from 127.0.0.1. A same-origin frame and an
// empty hidden frame sit beside it.
const startSites = async () => {
  let top = null;
  const partner = await listen((request, response) => {
    if (request.url === "/login") {
      response.end(
        html(
          `
        <h1>Partner sign-in</h1>
        <form id="login" onsubmit="event.preventDefault()">
          <input id="user" name="user" aria-label="User">
          <select id="role" aria-label="Role"><option value="r">Reader</option><option value="w">Writer</option></select>
          <button type="button" id="go" onclick="document.querySelector('#out').textContent = 'Welcome ' + document.querySelector('#user').value + ' as ' + document.querySelector('#role').value + (event.isTrusted ? ' by hand' : '')">Sign in</button>
        </form>
        <p id="out"></p>
        <iframe src="http://127.0.0.1:${top.address().port}/nested" width="300" height="140"></iframe>
      `,
          "Partner",
        ),
      );
      return;
    }
    response.statusCode = 404;
    response.end("");
  });
  top = await listen((request, response) => {
    if (request.url === "/nested") {
      response.end(
        html(
          `<p>Nested deep</p><p id="deep-out"></p>
        <button id="deep" onclick="document.querySelector('#deep-out').textContent = 'Deep clicked' + (event.isTrusted ? ' by hand' : '')">Deep button</button>
        <button>Twice</button>`,
          "Nested",
        ),
      );
      return;
    }
    response.end(
      html(
        `
      <p>Top page</p>
      <iframe id="partner" src="http://localhost:${partner.address().port}/login" width="500" height="320"></iframe>
      <iframe srcdoc="<p id='same-out'></p><button id='same' onclick='document.querySelector(&quot;#same-out&quot;).textContent = &quot;Same clicked&quot; + (event.isTrusted ? &quot; by hand&quot; : &quot;&quot;)'>Same origin</button><button>Twice</button>" width="300" height="90"></iframe>
      <iframe style="display:none" src="about:blank"></iframe>
    `,
        "Top",
      ),
    );
  });
  const ports = [top.address().port, partner.address().port];
  return {
    top,
    partner,
    url: `http://127.0.0.1:${ports[0]}/`,
    partnerOrigin: `http://localhost:${ports[1]}`,
    allowedOrigins: [
      `http://127.0.0.1:${ports[0]}`,
      `http://localhost:${ports[0]}`,
      `http://127.0.0.1:${ports[1]}`,
      `http://localhost:${ports[1]}`,
    ],
  };
};

test("reads frame selectors and leaves plain CSS alone", () => {
  assert.equal(frameKey("ea1356130844af4d9ef2eebb0886ae95"), "EA135613");
  assert.equal(frameSelector("EA135613", "#user"), "frame:EA135613 >> #user");
  assert.deepEqual(parseFrameSelector('frame:ea135613 >> form > input[name="user"]'), {
    key: "EA135613",
    selector: 'form > input[name="user"]',
  });
  assert.equal(frameSelector("EA135613"), "frame:EA135613");
  assert.deepEqual(parseFrameSelector("frame:EA135613"), { key: "EA135613", selector: "" });
  assert.equal(parseFrameSelector("#user"), null);
  assert.equal(parseFrameSelector("div >> span"), null);
});

test(
  "reads and works the frames of a page, also a cross-site one in a process of its own",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a page that embeds a sign-in form from another site.
    const sites = await startSites();
    context.onTestFinished(() => Promise.all([close(sites.top), close(sites.partner)]));
    const runtime = createBrowserRuntime({ chromePath, allowedOrigins: sites.allowedOrigins });
    context.onTestFinished(() => runtime.close());
    await runtime.perform("browser.open", { url: sites.url });

    // When the agent takes a snapshot, then the top page reads as before, and
    // each frame with content comes as one short line: its selector, URL, and sizes.
    const snapshot = await runtime.perform("browser.snapshot", {});
    assert.match(snapshot.text, /Top page/);
    assert.doesNotMatch(snapshot.text, /Partner sign-in/);
    const partner = snapshot.frames.find((frame) => frame.url.startsWith(sites.partnerOrigin));
    assert.ok(partner, JSON.stringify(snapshot.frames.map((frame) => frame.url)));
    assert.match(partner.selector, /^frame:[0-9A-F]{8}$/);
    assert.ok(partner.elements >= 3 && partner.textChars > 0, JSON.stringify(partner));
    assert.ok(
      snapshot.frames.every(
        (frame) => Object.keys(frame).toSorted().join() === "elements,selector,textChars,url",
      ),
      "no frame content in the page snapshot",
    );
    const nested = snapshot.frames.find((frame) => frame.url.endsWith("/nested"));
    assert.ok(nested, "the frame inside the cross-site frame is listed");
    const same = snapshot.frames.find((frame) => frame.url === "about:srcdoc");
    assert.ok(same, "the same-origin frame is listed");
    assert.equal(snapshot.frames.length, 3, "empty frames are left out");

    // When it reads that frame, then it gets the frame's text and frame-addressed selectors.
    const read = await runtime.perform("browser.snapshot", { selector: partner.selector });
    const key = partner.selector.slice("frame:".length);
    assert.equal(read.frame, key);
    assert.match(read.text, /Partner sign-in/);
    assert.ok(read.elements.some((element) => element.selector === `${partner.selector} >> #user`));
    assert.equal(read.frames, undefined);
    await assert.rejects(
      runtime.perform("browser.click", { selector: partner.selector }),
      /Name an element in the frame/,
    );

    // When it types, selects, and clicks by a label only that frame has, then the
    // frame's own script sees it, and the click comes as real input.
    const typed = await runtime.perform("browser.type", {
      selector: `${partner.selector} >> #user`,
      value: "alice",
    });
    assert.equal(typed.frame, key);
    assert.equal(typed.selector, `${partner.selector} >> #user`);
    const scrolled = await runtime.perform("browser.scroll", {
      selector: `${partner.selector} >> #user`,
    });
    assert.equal(scrolled.scrolledTo, `${partner.selector} >> #user`);
    await runtime.perform("browser.select", {
      selector: `${partner.selector} >> #role`,
      label: "Writer",
    });
    const clicked = await runtime.perform("browser.click", { text: "Sign in" });
    assert.equal(clicked.frame, key);
    const scoped = await runtime.perform("browser.snapshot", {
      selector: `${partner.selector} >> #out`,
    });
    assert.equal(scoped.text, "Welcome alice as w by hand");
    assert.equal(scoped.frames, undefined);

    // When it clicks by selector in the frame nested in the cross-site one, and in
    // the same-origin one, then each click lands on its element.
    await runtime.perform("browser.click", { selector: `${nested.selector} >> #deep` });
    assert.equal(
      (await runtime.perform("browser.snapshot", { selector: `${nested.selector} >> #deep-out` }))
        .text,
      "Deep clicked by hand",
    );
    await runtime.perform("browser.click", { selector: `${same.selector} >> #same` });
    assert.equal(
      (await runtime.perform("browser.snapshot", { selector: `${same.selector} >> #same-out` }))
        .text,
      "Same clicked by hand",
    );

    // A label that more than one frame has is clicked nowhere.
    await assert.rejects(
      runtime.perform("browser.click", { text: "Twice" }),
      /2 frames have a clickable element with the label Twice/,
    );

    // A frame key that is gone, or a selector the frame lacks, fails with a clear message.
    await assert.rejects(
      runtime.perform("browser.click", { selector: "frame:00000000 >> #user" }),
      /No frame 00000000 on this page any more/,
    );
    await assert.rejects(
      runtime.perform("browser.click", { selector: `${partner.selector} >> #missing` }),
      /No element matches #missing/,
    );
  },
);

// One test's own pages, by path. A page given as a function gets the
// server's origin on 127.0.0.1 and on localhost, another site, whose pages
// run in a process of their own when 127.0.0.1 embeds them.
const servePages = async (context, pages) => {
  const sites = {};
  const server = await listen((request, response) => {
    const page = pages[request.url];
    if (page === undefined) response.statusCode = 404;
    response.end(html(typeof page === "function" ? page(sites) : (page ?? ""), "Frames"));
  });
  context.onTestFinished(() => close(server));
  sites.origin = `http://127.0.0.1:${server.address().port}`;
  sites.other = `http://localhost:${server.address().port}`;
  const runtime = createBrowserRuntime({ chromePath, allowedOrigins: [sites.origin, sites.other] });
  context.onTestFinished(() => runtime.close());
  await runtime.perform("browser.open", { url: `${sites.origin}/` });
  return runtime;
};

// Each document notes the clicks it takes in its #out: the element's id, and whether by hand.
const noteClicks = `<p id="out"></p><script>document.addEventListener("click", (event) => { document.querySelector("#out").textContent += (event.target.id || event.target.tagName) + (event.isTrusted ? " by hand" : "") + ";"; }, true)</script>`;
const flat = "<style>body { margin: 0 } iframe { border: 0; display: block }</style>";

test(
  "refuses a label a frame past the snapshot's first twelve also has",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given thirteen frames, where the first and the last have a Pay button.
    const frames = Array.from(
      { length: 13 },
      (_, index) =>
        `<iframe srcdoc="<button>${index === 0 || index === 12 ? "Pay" : `Other ${index}`}</button>" width="90" height="40"></iframe>`,
    ).join("");
    const runtime = await servePages(context, { "/": `<p>Many frames</p>${frames}` });

    // When the agent takes a snapshot, then it lists twelve and says there are more.
    const snapshot = await runtime.perform("browser.snapshot", {});
    assert.equal(snapshot.frames.length, 12);
    assert.equal(snapshot.framesOnPage, 13);

    // When it clicks Pay by its label, then no frame takes it.
    await assert.rejects(
      runtime.perform("browser.click", { text: "Pay" }),
      /2 frames have a clickable element with the label Pay/,
    );
  },
);

test(
  "clicks where the element shows in a same-site frame inside another",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given frame b inside frame a, each away from the corner of the document that embeds it.
    const runtime = await servePages(context, {
      "/": `${flat}${noteClicks}<div style="padding: 50px 0 0 60px"><iframe src="/a" width="600" height="400"></iframe></div>`,
      "/a": `${flat}${noteClicks}<div style="padding: 30px 0 0 40px"><iframe src="/b" width="400" height="200"></iframe></div>`,
      "/b": `${flat}<button id="target">Target</button>${noteClicks}`,
    });
    const { frames } = await runtime.perform("browser.snapshot", {});
    const a = frames.find((frame) => frame.url.endsWith("/a"));
    const b = frames.find((frame) => frame.url.endsWith("/b"));

    // When the agent clicks the button in b, then b takes the click, and neither a nor the page does.
    await runtime.perform("browser.click", { selector: `${b.selector} >> #target` });
    const out = async (selector) => (await runtime.perform("browser.snapshot", { selector })).text;
    assert.equal(await out(`${b.selector} >> #out`), "target by hand;");
    assert.equal(await out(`${a.selector} >> #out`), "");
    assert.equal(await out("#out"), "");
  },
);

test(
  "fails a click in a frame something covers, at any frame boundary up to the page",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a same-origin and a cross-site frame under an overlay on the page,
    // and a frame inside the cross-site one under an overlay of its own; on
    // /through, the same overlays let clicks through, as pointer-events: none does.
    const button = (name) => `${flat}<button id="target">${name}</button>${noteClicks}`;
    const covered = (through) => (sites) =>
      `${flat}${noteClicks}<iframe src="/same" width="300" height="80"></iframe>` +
      `<iframe src="${sites.other}/cross${through}" width="400" height="200"></iframe>` +
      `<div id="cover" style="position: fixed; inset: 0; background: rgb(0 0 0 / 20%)${through ? "; pointer-events: none" : ""}"></div>`;
    const cross = (through) => (sites) =>
      `${button("Cross")}<div style="position: relative; width: 300px; height: 80px">` +
      `<iframe src="${sites.origin}/inner" width="300" height="80"></iframe>` +
      `<div id="inner-cover" style="position: absolute; inset: 0${through ? "; pointer-events: none" : ""}"></div></div>`;
    const runtime = await servePages(context, {
      "/": covered(""),
      "/through": covered("?through"),
      "/cross": cross(""),
      "/cross?through": cross("?through"),
      "/same": button("Same"),
      "/inner": button("Inner"),
    });
    const frames = async () => {
      const found = (await runtime.perform("browser.snapshot", {})).frames;
      return {
        same: found.find((frame) => frame.url.endsWith("/same")).selector,
        cross: found.find((frame) => frame.url.includes("/cross")).selector,
        inner: found.find((frame) => frame.url.endsWith("/inner")).selector,
      };
    };
    const out = async (selector) => (await runtime.perform("browser.snapshot", { selector })).text;

    // When the agent clicks a button in each frame, then each click fails and
    // names what covers the frame, in the document that holds it.
    const { same, cross: partner, inner } = await frames();
    for (const frame of [same, partner]) {
      await assert.rejects(
        runtime.perform("browser.click", { selector: `${frame} >> #target` }),
        /^Error: The element is covered by #cover\. Close or move what covers it, then click again\.$/,
      );
    }
    await assert.rejects(
      runtime.perform("browser.click", { selector: `${inner} >> #target` }),
      new RegExp(`The element is covered by ${partner} >> #inner-cover\\.`),
    );
    // And no document took a click.
    for (const selector of ["#out", `${same} >> #out`, `${partner} >> #out`, `${inner} >> #out`]) {
      assert.equal(await out(selector), "", selector);
    }

    // When the overlays let clicks through, then each click lands on its button.
    const { url } = await runtime.perform("browser.snapshot", {});
    await runtime.perform("browser.open", { url: new URL("/through", url).href });
    const through = await frames();
    for (const frame of [through.same, through.cross, through.inner]) {
      await runtime.perform("browser.click", { selector: `${frame} >> #target` });
      assert.equal(await out(`${frame} >> #out`), "target by hand;", frame);
    }
  },
);

test(
  "clicks in a frame inside a shadow tree, open or closed, unless the tree covers it",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a frame in an open shadow tree and one in a closed one, which the
    // page shows as their hosts, and one in an open tree under an overlay of that tree's.
    const runtime = await servePages(context, {
      "/": `${flat}<div id="open"></div><div id="closed"></div><div id="covered"></div><script>
        for (const mode of ["open", "closed"]) {
          document.getElementById(mode).attachShadow({ mode }).innerHTML =
            '<iframe src="/shadow?' + mode + '" width="300" height="80" style="border: 0; display: block"></iframe>';
        }
        document.getElementById("covered").attachShadow({ mode: "open" }).innerHTML =
          '<div style="position: relative"><iframe src="/shadow?covered" width="300" height="80" style="border: 0; display: block"></iframe>' +
          '<div id="shade" style="position: absolute; inset: 0"></div></div>';
      </script>`,
      "/shadow?open": `${flat}<button id="target">Open</button>${noteClicks}`,
      "/shadow?closed": `${flat}<button id="target">Closed</button>${noteClicks}`,
      "/shadow?covered": `${flat}<button id="target">Covered</button>${noteClicks}`,
    });
    const { frames } = await runtime.perform("browser.snapshot", {});

    // When the agent clicks the button in each, then each takes its click.
    for (const mode of ["open", "closed"]) {
      const { selector } = frames.find((frame) => frame.url.endsWith(`?${mode}`));
      await runtime.perform("browser.click", { selector: `${selector} >> #target` });
      const { text } = await runtime.perform("browser.snapshot", {
        selector: `${selector} >> #out`,
      });
      assert.equal(text, "target by hand;", mode);
    }

    // When it clicks the one under the tree's overlay, then the click fails.
    const covered = frames.find((frame) => frame.url.endsWith("?covered")).selector;
    await assert.rejects(
      runtime.perform("browser.click", { selector: `${covered} >> #target` }),
      /The element is covered by /,
    );
  },
);

// Three stacked buttons, so a click at a stale point lands on a decoy.
const stacked = `${flat}${["decoy", "target", "decoy2"].map((id) => `<button id="${id}" style="display: block; width: 200px; height: 40px">${id}</button>`).join("")}${noteClicks}`;

test(
  "never clicks elsewhere in a same-site frame that slides in on its page",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a same-site frame in a modal that slides up when the page's Open is clicked.
    const runtime = await servePages(context, {
      "/": `${flat}<button id="open" onclick="document.querySelector('#modal').style.transform = 'translateY(0)'">Open</button>
        <div id="modal" style="position: fixed; left: 0; top: 100px; transition: transform 0.3s linear; transform: translateY(400px)">
        <iframe src="/frame" width="300" height="200"></iframe></div>`,
      "/frame": stacked,
    });
    const frame = (await runtime.perform("browser.snapshot", {})).frames[0].selector;

    // When the agent opens the modal and at once clicks the frame's target,
    // then the click lands on the target or fails as still moving, never on a decoy.
    await runtime.perform("browser.click", { selector: "#open" });
    const clicked = await runtime
      .perform("browser.click", { selector: `${frame} >> #target` })
      .then(
        () => "clicked",
        (error) => error.message,
      );
    const { text } = await runtime.perform("browser.snapshot", { selector: `${frame} >> #out` });
    assert.ok(
      (clicked === "clicked" && text === "target by hand;") ||
        (clicked === "The element is still moving" && text === ""),
      `${clicked}; the frame took ${text || "nothing"}`,
    );
  },
);

test(
  "clicks in frames below the fold of a page that scrolls smoothly",
  { skip: chromePath ? false : "Chrome is unavailable" },
  async (context) => {
    // Given a same-site and a cross-site frame far down a page with scroll-behavior: smooth.
    const runtime = await servePages(context, {
      "/": (
        sites,
      ) => `<style>html { scroll-behavior: smooth } body { margin: 0 } iframe { border: 0; display: block }</style>
        <div style="height: 4000px"></div><iframe src="/frame" width="300" height="200"></iframe>
        <div style="height: 4000px"></div><iframe src="${sites.other}/frame" width="300" height="200"></iframe>
        <div style="height: 4000px"></div>`,
      "/frame": stacked,
    });
    const { frames } = await runtime.perform("browser.snapshot", {});
    assert.equal(frames.length, 2);

    // When the agent clicks each frame's target, then each takes its click.
    for (const { selector } of frames) {
      await runtime.perform("browser.click", { selector: `${selector} >> #target` });
      const { text } = await runtime.perform("browser.snapshot", {
        selector: `${selector} >> #out`,
      });
      assert.equal(text, "target by hand;", selector);
    }
  },
);
