import assert from "node:assert/strict";
import { test } from "vite-plus/test";
import { createBrowserManager } from "../src/browser-manager.js";
import { checkHandbackWait, startHandbackWait } from "../src/handback-wait.js";

const createRuntime = () => ({
  async perform() {
    return {};
  },
  surfaceControl() {},
  async surfaceInput() {},
  async close() {},
  onDead() {},
  onTabsChanged() {},
});

const session = { id: "ses_one", directory: "/repo" };
const start = (manager) => startHandbackWait(manager, { type: "handback", session });
const check = (manager, state) => checkHandbackWait(manager, { id: "wait-1", state });

test("wakes the chat once the user hands its browser back, not while they still hold it", async () => {
  // Given a chat whose browser the user takes while the agent waits.
  const manager = createBrowserManager({ createRuntime });
  await manager.perform("browser.open", { url: "https://login.test" }, undefined, {
    directory: "/repo",
    sessionId: "ses_one",
  });
  const started = start(manager);
  assert.equal(started.ok, true);
  await manager.surfaceInput([{ type: "text", text: "me@example.test" }], { viewer: "viewer-1" });
  await manager.surfaceControl("user", "viewer-1");

  // When the host checks while they hold it, then the wait keeps waiting.
  assert.deepEqual(check(manager, started.state), { id: "wait-1", fired: false });

  // When they hand it back, then the wait fires.
  await manager.surfaceControl("none");
  assert.deepEqual(check(manager, started.state), {
    id: "wait-1",
    fired: true,
    summary: "The user handed the server browser back.",
  });
  await manager.close();
});

test("refuses a chat without a browser and wakes a chat whose browser closed or whose service restarted", async () => {
  // Given a chat with a browser and one without.
  const manager = createBrowserManager({ createRuntime });
  await manager.perform("browser.open", { url: "https://login.test" }, undefined, {
    directory: "/repo",
    sessionId: "ses_one",
  });

  // When waits start, then only the chat with a browser and the declared type are taken.
  assert.equal(
    startHandbackWait(manager, { type: "handback", session: { id: "ses_two", directory: "/repo" } })
      .ok,
    false,
  );
  assert.equal(startHandbackWait(manager, { type: "timer", session }).ok, false);
  const started = start(manager);

  // When the state comes from another process, or the browser closes, then the wait fires.
  const closed = {
    id: "wait-1",
    fired: true,
    summary: "The server browser of this chat closed before the user handed it back.",
  };
  assert.deepEqual(check(manager, { ...started.state, process: "earlier" }), closed);
  await manager.closeScope(started.state.scope);
  assert.deepEqual(check(manager, started.state), closed);
  await manager.close();
});
