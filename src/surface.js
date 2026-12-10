import { SURFACE_FRAME_MAX_BYTES, SURFACE_TEXT_MAX } from "@openchamber/sdk";

const BUTTON_NAMES = ["left", "middle", "right"];
// Hosts send no click count, so a press this soon after one this close (in
// frame pixels) continues it, and double and triple clicks select a word and a line.
const MULTI_CLICK_MS = 500;
const MULTI_CLICK_DISTANCE = 4;
const KEY_CODES = Object.freeze({
  Backspace: 8,
  Tab: 9,
  Enter: 13,
  Escape: 27,
  PageUp: 33,
  PageDown: 34,
  End: 35,
  Home: 36,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  Insert: 45,
  Delete: 46,
});
// Windows virtual keys for physical keys. Punctuation can't use its character
// code: '.' is 46 (Delete), "'" 39 (ArrowRight), '!' 33 (PageUp), and Chrome
// runs that key's editing command instead of typing the character.
const CODE_KEY_CODES = Object.freeze({
  Space: 32,
  Semicolon: 186,
  Equal: 187,
  Comma: 188,
  Minus: 189,
  Period: 190,
  Slash: 191,
  Backquote: 192,
  BracketLeft: 219,
  Backslash: 220,
  BracketRight: 221,
  Quote: 222,
  IntlBackslash: 226,
});
const virtualKeyCode = (key, code) =>
  KEY_CODES[key] ??
  (/^[a-z\d]$/i.test(key)
    ? key.toUpperCase().charCodeAt(0)
    : /^(Key[A-Z]|Digit\d)$/.test(code)
      ? code.charCodeAt(code.length - 1)
      : (CODE_KEY_CODES[code] ?? 0));

const modifiersMask = (modifiers) =>
  (modifiers.alt ? 1 : 0) |
  (modifiers.ctrl ? 2 : 0) |
  (modifiers.meta ? 4 : 0) |
  (modifiers.shift ? 8 : 0);

const mouseButton = (button) => BUTTON_NAMES[button] ?? "none";
// Hosts report a move without a button; Chrome only drags (selects text,
// moves sliders) when the move names the button being held.
const heldButton = (buttons) =>
  buttons & 1 ? "left" : buttons & 2 ? "right" : buttons & 4 ? "middle" : "none";

const baseCharacter = (key, code) => code === `Key${key.toUpperCase()}` || code === `Digit${key}`;

// scale: frame pixels per CSS pixel; the host sends positions in frame pixels.
// Settles when the input is handled or when it opens a dialog, which holds it
// until someone answers.
const untilDialog = (runtime, dispatched) =>
  new Promise((resolve, reject) => {
    const stop = runtime.onDialog(() => {
      stop();
      dispatched.catch(() => {});
      resolve();
    });
    dispatched.then(resolve, reject).finally(stop);
  });

const dispatchInput = async (page, event, scale, clickCount) => {
  if (event.type === "text") {
    await page.cdp.sendSession(page.sessionId, "Input.insertText", { text: event.text });
    return;
  }
  if (event.type === "pointer") {
    const types = { down: "mousePressed", up: "mouseReleased", move: "mouseMoved" };
    await page.cdp.sendSession(page.sessionId, "Input.dispatchMouseEvent", {
      type: types[event.action],
      x: event.x / scale,
      y: event.y / scale,
      button: event.action === "move" ? heldButton(event.buttons) : mouseButton(event.button),
      buttons: event.buttons,
      clickCount,
      modifiers: modifiersMask(event.modifiers),
    });
    return;
  }
  if (event.type === "wheel") {
    await page.cdp.sendSession(page.sessionId, "Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: event.x / scale,
      y: event.y / scale,
      deltaX: event.deltaX,
      deltaY: event.deltaY,
      modifiers: modifiersMask(event.modifiers),
    });
    return;
  }
  const { alt, ctrl, meta, shift } = event.modifiers;
  // The viewer's browser knows the user's layout; hosts before openchamber/openchamber#6051 omit it, and Firefox sends 0 for keys without one.
  const keyCode = event.keyCode || virtualKeyCode(event.key, event.code);
  const single = [...event.key].length === 1;
  // Option (Mac) and AltGr (Ctrl+Alt on Windows) compose characters. Chords that
  // leave the key on its base character are shortcuts. Linux Chrome refuses to
  // insert text while Ctrl is down, so AltGr text is sent without Ctrl+Alt.
  const composed = single && alt && !baseCharacter(event.key, event.code);
  const modifiers = composed && ctrl ? { alt: false, ctrl: false, meta, shift } : event.modifiers;
  const down = event.action === "down";
  const text =
    down && single && !meta && (composed || (!alt && !ctrl))
      ? event.key
      : down && event.key === "Enter" && !alt && !ctrl && !meta
        ? "\r"
        : null;
  const selectAll = down && event.key.toLowerCase() === "a" && (ctrl || meta) && !alt && !shift;
  await page.cdp.sendSession(page.sessionId, "Input.dispatchKeyEvent", {
    type: down ? "keyDown" : "keyUp",
    key: event.key,
    code: event.code,
    modifiers: modifiersMask(modifiers),
    windowsVirtualKeyCode: keyCode,
    nativeVirtualKeyCode: keyCode,
    ...(text ? { text, unmodifiedText: text } : {}),
    ...(selectAll ? { commands: ["selectAll"] } : {}),
  });
};

// Follows focus through open shadow roots and same-origin frames. Password
// fields, inaccessible frames, and oversized selections copy nothing.
const clipboardExpression = `(() => {
  let root = document;
  let ownerDocument = document;
  for (let depth = 0; depth < 64; depth += 1) {
    const active = root.activeElement;
    if (active?.tagName === 'IFRAME' || active?.tagName === 'FRAME') {
      const childDocument = active.contentDocument;
      if (!childDocument) return '';
      root = childDocument;
      ownerDocument = childDocument;
      continue;
    }
    if (active?.shadowRoot) {
      root = active.shadowRoot;
      continue;
    }
    let text;
    if (active?.tagName === 'INPUT' || active?.tagName === 'TEXTAREA') {
      if (active.type === 'password' || !Number.isInteger(active.selectionStart)
        || !Number.isInteger(active.selectionEnd)
        || active.selectionEnd - active.selectionStart > ${SURFACE_TEXT_MAX}) return '';
      text = active.value.slice(active.selectionStart, active.selectionEnd);
    } else {
      const selection = root.getSelection?.() ?? ownerDocument.getSelection();
      text = selection?.toString() ?? '';
    }
    return text.length > ${SURFACE_TEXT_MAX} ? '' : text;
  }
  return '';
})()`;

const stopScreencast = (page) => {
  if (page?.cdp.isOpen)
    void page.cdp.sendSession(page.sessionId, "Page.stopScreencast").catch(() => {});
};

export const createSurface = (runtime) => {
  const waiters = new Set();
  let page = null;
  let unsubscribe = null;
  let latest = null;
  let sequence = 0;
  let closed = false;
  let startPromise = null;
  // Bumps whenever the runtime's active tab changes.
  let target = 0;
  let swallowEscapeUp = false;
  let lastPress = null;

  const clickCount = (event) => {
    if (event.type !== "pointer" || event.action === "move") return 0;
    if (event.action === "up") return lastPress?.count ?? 1;
    const now = Date.now();
    const continues =
      lastPress?.button === event.button &&
      now - lastPress.at <= MULTI_CLICK_MS &&
      Math.abs(event.x - lastPress.x) <= MULTI_CLICK_DISTANCE &&
      Math.abs(event.y - lastPress.y) <= MULTI_CLICK_DISTANCE;
    lastPress = {
      at: now,
      x: event.x,
      y: event.y,
      button: event.button,
      count: continues ? lastPress.count + 1 : 1,
    };
    return lastPress.count;
  };

  const finishWaiter = (waiter, value) => {
    if (!waiters.delete(waiter)) return;
    clearTimeout(waiter.timer);
    waiter.signal?.removeEventListener("abort", waiter.onAbort);
    waiter.resolve(value);
  };

  const publish = (frame) => {
    latest = frame;
    for (const waiter of waiters) {
      if (frame.sequence > waiter.after) finishWaiter(waiter, frame);
    }
  };

  const detach = () => {
    unsubscribe?.();
    unsubscribe = null;
    stopScreencast(page);
    page = null;
  };

  const startSurface = async () => {
    // A page swapping renderers mid-navigation briefly refuses page commands.
    const retryUntil = Date.now() + 2_000;
    for (;;) {
      const expected = target;
      const current = await runtime.surfacePage();
      if (closed) throw new Error("Surface is closed");
      if (page?.sessionId === current.sessionId && unsubscribe) return current;
      detach();
      page = current;
      unsubscribe = current.cdp.onEvent((event) => {
        if (event.sessionId !== current.sessionId || event.method !== "Page.screencastFrame")
          return;
        void current.cdp
          .sendSession(current.sessionId, "Page.screencastFrameAck", {
            sessionId: event.params.sessionId,
          })
          .catch(() => {});
        const bytes = Buffer.from(String(event.params.data ?? ""), "base64");
        if (bytes.length === 0 || bytes.length > SURFACE_FRAME_MAX_BYTES) return;
        sequence += 1;
        // In image pixels, which the host gives its canvas, so a frame at the
        // viewer's pixel ratio is drawn one to one instead of scaled down.
        publish({
          sequence,
          bytes,
          mime: "image/jpeg",
          width: Math.round(
            (event.params.metadata?.deviceWidth ?? runtime.viewport?.width ?? 0) * runtime.scale,
          ),
          height: Math.round(
            (event.params.metadata?.deviceHeight ?? runtime.viewport?.height ?? 0) * runtime.scale,
          ),
          title: runtime.title,
        });
      });
      try {
        await current.cdp.sendSession(current.sessionId, "Page.startScreencast", {
          format: "jpeg",
          // DevTools is small text; 72 blurs it.
          quality: current.devtools ? 90 : 72,
          everyNthFrame: 1,
        });
      } catch (error) {
        detach();
        if (closed || Date.now() > retryUntil) throw error;
        await new Promise((resolve) => setTimeout(resolve, 50));
        continue;
      }
      if (closed) {
        detach();
        throw new Error("Surface is closed");
      }
      if (expected === target) return current;
      // The active tab changed while this stream started (opening the first
      // page does that too); drop it so the next pass streams from scratch.
      detach();
    }
  };

  const start = () => {
    if (closed) return Promise.reject(new Error("Surface is closed"));
    if (!startPromise)
      startPromise = startSurface()
        .catch((error) => {
          unsubscribe?.();
          unsubscribe = null;
          page = null;
          throw error;
        })
        .finally(() => {
          startPromise = null;
        });
    return startPromise;
  };

  return {
    async frame({ after, wait, signal }) {
      if (closed) return null;
      signal?.throwIfAborted();
      await start();
      signal?.throwIfAborted();
      if (latest && latest.sequence > after) return latest;
      if (wait === 0) return null;
      return new Promise((resolve, reject) => {
        const waiter = { after, signal, resolve, reject, timer: null, onAbort: null };
        waiter.onAbort = () => {
          if (!waiters.delete(waiter)) return;
          clearTimeout(waiter.timer);
          reject(signal.reason ?? new DOMException("Frame request cancelled", "AbortError"));
        };
        waiter.timer = setTimeout(() => finishWaiter(waiter, null), wait);
        waiter.timer.unref?.();
        signal?.addEventListener("abort", waiter.onAbort, { once: true });
        waiters.add(waiter);
      });
    },
    async input(events, theme = null) {
      const current = await start();
      // DevTools draw their own context menus.
      const menu = current.devtools ? null : runtime.contextMenu;
      for (const event of events) {
        if (
          event.type === "key" &&
          event.key === "Escape" &&
          event.action === "up" &&
          swallowEscapeUp
        ) {
          swallowEscapeUp = false;
          continue;
        }
        const secondary = menu !== null && event.type === "pointer" && event.button === 2;
        if (menu?.isOpen) {
          // Escape and the wheel only dismiss the menu; other keys and a new
          // right click dismiss it and go on to the page.
          const dismissOnly =
            event.type === "wheel" || (event.type === "key" && event.key === "Escape");
          if (dismissOnly || event.type === "key" || (secondary && event.action === "down"))
            await menu.close();
          if (dismissOnly) {
            swallowEscapeUp = event.type === "key";
            continue;
          }
        }
        // Input waits on an open dialog, and OpenChamber restarts a service
        // whose request outlives its timeout, so input stops at a dialog and
        // the dock answers it.
        if (runtime.dialog) return;
        if (secondary && event.action === "down") await menu.observe(current).catch(() => {});
        await untilDialog(runtime, dispatchInput(current, event, runtime.scale, clickCount(event)));
        if (secondary && event.action === "up") await menu.settle(current, theme).catch(() => {});
      }
    },
    control(controller) {
      // The manager repeats the viewer's claim with every input batch; only a
      // change of hands closes the menu.
      if (runtime.controller !== controller) void runtime.contextMenu.close();
      runtime.controller = controller;
    },
    resize(size) {
      return runtime.setPanelSize(size);
    },
    async clipboard() {
      const current = await start();
      const response = await current.cdp.sendSession(current.sessionId, "Runtime.evaluate", {
        expression: clipboardExpression,
        returnByValue: true,
      });
      return typeof response.result?.value === "string" ? response.result.value : "";
    },
    // The active tab changed: stop streaming the old one and wake long polls so
    // the next request starts on the new tab.
    retarget() {
      target += 1;
      lastPress = null;
      detach();
      latest = null;
      for (const waiter of waiters) finishWaiter(waiter, null);
    },
    async close() {
      if (closed) return;
      closed = true;
      for (const waiter of waiters) finishWaiter(waiter, null);
      await startPromise?.catch(() => {});
      detach();
    },
  };
};
