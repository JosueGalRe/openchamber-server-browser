// The frames inside a tab, for agent actions. A same-site iframe shares its
// page's renderer and shows in the page's frame tree. A cross-site iframe runs
// in a process of its own: Chrome lists it as an `iframe` target whose
// `parentId` is the target that embeds it, and it needs a session of its own.
// Scripts run in an isolated world of each frame, so the page's own scripts
// cannot see or change them.

import { FRAME_POINT_FUNCTION } from "./page-scripts.js";

const WORLD_NAME = "openchamber-agent-frames";
const FRAME_KEY_LENGTH = 8;
// Frames beyond these are left out of a snapshot, and the result says so.
export const MAX_FRAMES = 12;
const MAX_FRAME_DEPTH = 6;

// `frame:<key> >> <css>` addresses an element inside a frame, and `frame:<key>`
// alone its whole document. The key is the start of Chrome's frame id, which
// stays the same while the frame lives.
const FRAME_SELECTOR = /^frame:([0-9A-F]{4,32})(?:\s*>>\s*([\s\S]+))?$/i;

export const frameKey = (frameId) => String(frameId).slice(0, FRAME_KEY_LENGTH).toUpperCase();

export const frameSelector = (key, selector) =>
  selector ? `frame:${key} >> ${selector}` : `frame:${key}`;

export const parseFrameSelector = (selector) => {
  const match = typeof selector === "string" ? FRAME_SELECTOR.exec(selector.trim()) : null;
  return match ? { key: match[1].toUpperCase(), selector: (match[2] ?? "").trim() } : null;
};

// Sessions to cross-site frames, per CDP connection and frame target. Chrome
// ends a session when its frame goes away; a stale one is attached again.
const attachedSessions = new WeakMap();

const sessionsOf = (cdp) => {
  let sessions = attachedSessions.get(cdp);
  if (!sessions) {
    sessions = new Map();
    attachedSessions.set(cdp, sessions);
  }
  return sessions;
};

const attachFrameTarget = async (cdp, targetId) => {
  const sessions = sessionsOf(cdp);
  const known = sessions.get(targetId);
  if (known) {
    try {
      await cdp.sendSession(known, "Runtime.evaluate", { expression: "0", returnByValue: true });
      return known;
    } catch {
      sessions.delete(targetId);
    }
  }
  const sessionId = await cdp.attach(targetId);
  sessions.set(targetId, sessionId);
  return sessionId;
};

const walkTree = (node, visit, depth = 0) => {
  if (!node?.frame || depth > MAX_FRAME_DEPTH) return;
  visit(node.frame, depth);
  for (const child of node.childFrames ?? []) walkTree(child, visit, depth + 1);
};

// Every frame below the tab's main frame, in document order per process, each
// with the session that can run scripts in it, and the frame that embeds it
// with that one's session: the same for a frame inside the same process, the
// embedding target's for the root of a cross-site frame's own process.
export const listFrames = async (page) => {
  const frames = [];
  const seen = new Set();
  let mainFrameId = null;
  const addTree = async (sessionId, parentSessionId) => {
    const { frameTree } = await page.cdp.sendSession(sessionId, "Page.getFrameTree");
    walkTree(frameTree, (frame, depth) => {
      if (!parentSessionId && depth === 0) mainFrameId = frame.id;
      if ((depth === 0 && !parentSessionId) || seen.has(frame.id)) return;
      seen.add(frame.id);
      frames.push({
        id: frame.id,
        key: frameKey(frame.id),
        url: String(frame.url ?? ""),
        sessionId,
        parentId: frame.parentId ?? null,
        parentSessionId: depth === 0 ? parentSessionId : sessionId,
      });
    });
  };
  await addTree(page.sessionId, null);

  let targets = [];
  try {
    targets = (await page.cdp.send("Target.getTargets")).targetInfos ?? [];
    // Chrome ends a frame's session with its target; the entry goes too.
    const live = new Set(targets.map((info) => info.targetId));
    const sessions = sessionsOf(page.cdp);
    for (const targetId of sessions.keys()) if (!live.has(targetId)) sessions.delete(targetId);
  } catch {}
  const iframes = targets.filter((info) => info.type === "iframe");
  const owners = [page.targetId];
  const ownerSessions = new Map([[page.targetId, page.sessionId]]);
  // Every frame, past the snapshot's MAX_FRAMES too: a click by label checks them all.
  for (let index = 0; index < owners.length; index += 1) {
    for (const info of iframes.filter((candidate) => candidate.parentId === owners[index])) {
      if (owners.includes(info.targetId)) continue;
      try {
        const sessionId = await attachFrameTarget(page.cdp, info.targetId);
        await addTree(sessionId, ownerSessions.get(owners[index]));
        owners.push(info.targetId);
        ownerSessions.set(info.targetId, sessionId);
      } catch {}
    }
  }
  const byId = new Map(frames.map((frame) => [frame.id, frame]));
  for (const frame of frames) {
    frame.parent = byId.get(frame.parentId) ?? null;
    frame.parentIsPage = frame.parentId === mainFrameId;
  }
  return frames;
};

export const findFrame = async (page, key) => {
  const frames = await listFrames(page);
  const matches = frames.filter(
    (frame) => frame.key.startsWith(key) || frame.id.toUpperCase().startsWith(key),
  );
  if (matches.length === 0)
    throw new Error(`No frame ${key} on this page any more; take a new browser.snapshot`);
  if (matches.length > 1)
    throw new Error(`More than one frame starts with ${key}; use more of its id`);
  return matches[0];
};

// Where a click at a point in a frame's viewport goes. At each frame boundary
// up to the page, the frame's element must be what shows at the point in the
// document that embeds it, so a click fails, naming what covers it, where a
// user's would land on something else. Chrome takes the input on the session
// of the frame's process, in the coordinates of that process's root frame;
// routed down from the page instead, a click in a frame inside a cross-site
// one can miss it after a click in another frame.
export const clickPoint = async (page, frame, x, y) => {
  let point = { x, y };
  let input = null;
  for (let current = frame; current; current = current.parent) {
    if (!input && current.parentSessionId !== frame.sessionId) {
      input = { sessionId: frame.sessionId, ...point };
    }
    point = await pointInParent(page, current, point);
    if (current.parentIsPage) return input ?? { sessionId: page.sessionId, ...point };
  }
  throw new Error(`No frame ${frame.key} on this page any more; take a new browser.snapshot`);
};

// The point in the document that embeds the frame, from an isolated world
// there, on the frame's element.
const pointInParent = async (page, frame, point) => {
  const send = (method, params) => page.cdp.sendSession(frame.parentSessionId, method, params);
  const { backendNodeId } = await send("DOM.getFrameOwner", { frameId: frame.id });
  const { executionContextId } = await send("Page.createIsolatedWorld", {
    frameId: frame.parentId,
    worldName: WORLD_NAME,
  });
  const { object } = await send("DOM.resolveNode", { backendNodeId, executionContextId });
  const response = await send("Runtime.callFunctionOn", {
    objectId: object.objectId,
    functionDeclaration: FRAME_POINT_FUNCTION,
    arguments: [
      { value: point.x },
      { value: point.y },
      { value: frame.parent ? `${frameSelector(frame.parent.key)} >> ` : "" },
    ],
    returnByValue: true,
    awaitPromise: true,
  });
  void send("Runtime.releaseObject", { objectId: object.objectId }).catch(() => {});
  const result = response.result?.value;
  if (response.exceptionDetails || !result)
    throw new Error("The frame's place on the page is unknown");
  if (result.ok !== true) throw new Error(result.error);
  return { x: result.x, y: result.y };
};

export const evaluateInFrame = async (page, frame, expression) => {
  const world = await page.cdp.sendSession(frame.sessionId, "Page.createIsolatedWorld", {
    frameId: frame.id,
    worldName: WORLD_NAME,
  });
  const response = await page.cdp.sendSession(frame.sessionId, "Runtime.evaluate", {
    expression,
    contextId: world.executionContextId,
    returnByValue: true,
    awaitPromise: true,
  });
  if (response.exceptionDetails) {
    throw new Error(
      response.exceptionDetails.exception?.description ||
        response.exceptionDetails.text ||
        "Frame script failed",
    );
  }
  return response.result?.value ?? null;
};
