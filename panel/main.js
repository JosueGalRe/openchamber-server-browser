"use strict";
(() => {
  // node_modules/@openchamber/sdk/dist/api-version.js
  var OPENCHAMBER_SDK_CHANNEL = "openchamber.sdk";
  var OPENCHAMBER_SDK_API_VERSION = 1;

  // node_modules/@openchamber/sdk/dist/scrollbar-style.js
  var GUEST_SCROLLING_ATTRIBUTE = "data-oc-scrolling";
  var GUEST_SCROLLBAR_CSS = `
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${GUEST_SCROLLING_ATTRIBUTE}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${GUEST_SCROLLING_ATTRIBUTE}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;
  function installGuestScrollbarActivity(doc) {
    const root2 = doc.documentElement;
    if (root2.hasAttribute("data-oc-scrollbar-activity"))
      return;
    root2.setAttribute("data-oc-scrollbar-activity", "");
    const timers = /* @__PURE__ */ new WeakMap();
    doc.addEventListener("scroll", (event) => {
      const target = event.target === doc ? root2 : event.target;
      if (!(target instanceof Element))
        return;
      if (!target.hasAttribute("data-oc-scrolling"))
        target.setAttribute("data-oc-scrolling", "");
      const pending = timers.get(target);
      if (pending !== void 0)
        clearTimeout(pending);
      timers.set(target, setTimeout(() => {
        timers.delete(target);
        target.removeAttribute("data-oc-scrolling");
      }, 1e3));
    }, { capture: true, passive: true });
  }
  var GUEST_SCROLLBAR_SCRIPT = `(${installGuestScrollbarActivity.toString()})(document);`;

  // node_modules/@openchamber/sdk/dist/workspace.js
  var GUEST_STORAGE_KEY_MAX = 128;
  var GUEST_STORAGE_VALUE_BYTES = 65536;

  // node_modules/@openchamber/sdk/dist/shells.js
  var GUEST_SHELL_ID_MAX = 128;
  var GUEST_SHELL_OUTPUT_TAIL_MAX = 65536;

  // node_modules/@openchamber/sdk/dist/microphone.js
  var GUEST_MICROPHONE_SAMPLE_RATE_MIN = 8e3;
  var GUEST_MICROPHONE_SAMPLE_RATE_MAX = 192e3;
  var GUEST_MICROPHONE_OPEN_TIMEOUT_MS = 12e4;
  var createSampleQueue = (capacity) => {
    const chunks = [];
    let offset = 0;
    let queued = 0;
    return {
      push: (samples) => {
        chunks.push(samples);
        queued += samples.length;
        while (queued - offset > capacity && chunks.length > 1) {
          const dropped = chunks.shift();
          queued -= dropped?.length ?? 0;
          offset = 0;
        }
      },
      pull: (out) => {
        let written = 0;
        while (written < out.length && chunks.length > 0) {
          const head = chunks[0];
          const count = Math.min(out.length - written, head.length - offset);
          out.set(head.subarray(offset, offset + count), written);
          written += count;
          offset += count;
          if (offset >= head.length) {
            chunks.shift();
            queued -= head.length;
            offset = 0;
          }
        }
        out.fill(0, written);
      },
      clear: () => {
        chunks.length = 0;
        offset = 0;
        queued = 0;
      },
      get size() {
        return queued - offset;
      }
    };
  };

  // node_modules/@openchamber/sdk/dist/status-controls.js
  var GUEST_STATUS_CONTROLS_MAX = 4;
  var GUEST_STATUS_CONTROL_ID = /^[a-z][a-z0-9-]{0,39}$/;
  var GUEST_STATUS_CONTROL_LABEL_MAX = 60;
  var GUEST_STATUS_CONTROL_OPTIONS_MAX = 16;
  var GUEST_STATUS_CONTROL_VALUE_MAX = 80;
  var isControlObject = (value) => Object(value) === value && !Array.isArray(value);
  var hasOnlyKeys = (value, keys) => Object.keys(value).every((key) => keys.includes(key));
  var isLabel = (value) => String(value) === value && value.length >= 1 && value.length <= GUEST_STATUS_CONTROL_LABEL_MAX;
  var isValue = (value) => String(value) === value && value.length >= 1 && value.length <= GUEST_STATUS_CONTROL_VALUE_MAX;
  var isGuestStatusControls = (controls) => {
    if (!Array.isArray(controls) || controls.length > GUEST_STATUS_CONTROLS_MAX)
      return false;
    const ids = /* @__PURE__ */ new Set();
    for (const control of controls) {
      if (!isControlObject(control) || !GUEST_STATUS_CONTROL_ID.test(control.id) || !isLabel(control.label))
        return false;
      if (control.disabled !== void 0 && control.disabled !== true && control.disabled !== false)
        return false;
      if (ids.has(control.id))
        return false;
      ids.add(control.id);
      if (control.kind === "button") {
        if (!hasOnlyKeys(control, ["kind", "id", "label", "disabled"]))
          return false;
        continue;
      }
      if (control.kind !== "select" || !hasOnlyKeys(control, ["kind", "id", "label", "value", "options", "disabled"]))
        return false;
      if (!isValue(control.value) || !Array.isArray(control.options) || control.options.length < 1 || control.options.length > GUEST_STATUS_CONTROL_OPTIONS_MAX)
        return false;
      const values = /* @__PURE__ */ new Set();
      for (const option of control.options) {
        if (!isControlObject(option) || !hasOnlyKeys(option, ["value", "label"]) || !isValue(option.value) || !isLabel(option.label) || values.has(option.value))
          return false;
        values.add(option.value);
      }
      if (!values.has(control.value))
        return false;
    }
    return true;
  };

  // node_modules/@openchamber/sdk/dist/manifest.js
  var GUEST_PROVIDER_LOGO_BYTES_MAX = 1024 * 1024;
  var TRACKER_URL_TOKENS = ["{id}", "{segment}", "{segments+}"];
  var TRACKER_URL_TOKEN_SET = new Set(TRACKER_URL_TOKENS);

  // node_modules/@openchamber/sdk/dist/session-events.js
  var GUEST_SESSION_EVENT_TYPES = [
    "turn-finished",
    "turn-failed",
    "permission-asked",
    "question-asked",
    "turn-started",
    "session-created",
    "session-archived",
    "session-deleted"
  ];
  var SESSION_EVENTS_IDLE_MS = 10 * 6e4;
  var EVENT_TYPES = new Set(GUEST_SESSION_EVENT_TYPES);

  // node_modules/@openchamber/sdk/dist/service-host.js
  var SERVICE_SCHEDULE_IDLE_MS = 10 * 6e4;
  var MENTIONS_IDLE_MS = 10 * 6e4;

  // node_modules/@openchamber/sdk/dist/file-editor.js
  var GUEST_FILE_EDITOR_CONTENT_MAX = 2e7;
  var GUEST_FILE_EDITOR_VERSION_MAX = 256;
  var fileEditorPayloadSize = (value) => "bytes" in value ? value.bytes.byteLength : value.content.length;
  var sameFileEditorDocument = (left, right) => {
    if (left.path !== right.path || left.readOnly !== right.readOnly)
      return false;
    if (left.encoding === "text" || right.encoding === "text") {
      return left.encoding === "text" && right.encoding === "text" && left.content === right.content;
    }
    if (left.bytes.byteLength !== right.bytes.byteLength)
      return false;
    for (let index = 0; index < left.bytes.byteLength; index += 1) {
      if (left.bytes[index] !== right.bytes[index])
        return false;
    }
    return true;
  };

  // node_modules/@openchamber/sdk/dist/popover.js
  var GUEST_POPOVER_ID = /^[A-Za-z0-9_-]{1,80}$/;
  var GUEST_POPOVER_COORDINATE_MAX = 1e5;
  var GUEST_POPOVER_WIDTH_MIN = 160;
  var GUEST_POPOVER_WIDTH_MAX = 640;
  var GUEST_POPOVER_HEIGHT_MIN = 48;
  var GUEST_POPOVER_HEIGHT_MAX = 480;
  var GUEST_POPOVER_DATA_MAX = 16e3;
  var GUEST_POPOVER_DATA_DEPTH_MAX = 32;
  var GUEST_POPOVER_SIDES = ["left", "right", "top", "bottom"];
  var hasBoundedJsonTree = (value, depth = 0, budget = { remaining: GUEST_POPOVER_DATA_MAX }) => {
    if (--budget.remaining < 0 || depth >= GUEST_POPOVER_DATA_DEPTH_MAX)
      return false;
    if (value === null)
      return true;
    const children = Array.isArray(value) ? value : Object(value) === value ? Object.values(value) : [];
    for (const item of children) {
      if (!hasBoundedJsonTree(item, depth + 1, budget))
        return false;
    }
    return true;
  };
  var isFiniteJson = (value) => {
    if (value === null || value === true || value === false)
      return true;
    if (Array.isArray(value))
      return Object.keys(value).every((key) => /^(0|[1-9]\d*)$/.test(key) && Number(key) < value.length) && value.every(isFiniteJson);
    if (Object(value) === value) {
      const prototype = Object.getPrototypeOf(value);
      return (prototype === null || prototype === Object.prototype) && Object.values(value).every(isFiniteJson);
    }
    return String(value) === value || Number.isFinite(value);
  };
  var isGuestPopoverRequest = (request2) => {
    try {
      if (String(request2.id) !== request2.id || !GUEST_POPOVER_ID.test(request2.id) || !Number.isFinite(request2.anchor.x) || Math.abs(request2.anchor.x) > GUEST_POPOVER_COORDINATE_MAX || !Number.isFinite(request2.anchor.y) || Math.abs(request2.anchor.y) > GUEST_POPOVER_COORDINATE_MAX || !Number.isFinite(request2.anchor.width) || !Number.isFinite(request2.anchor.height) || request2.anchor.width <= 0 || request2.anchor.height <= 0 || request2.anchor.width > GUEST_POPOVER_COORDINATE_MAX || request2.anchor.height > GUEST_POPOVER_COORDINATE_MAX || !Number.isInteger(request2.width) || request2.width < GUEST_POPOVER_WIDTH_MIN || request2.width > GUEST_POPOVER_WIDTH_MAX || !Number.isInteger(request2.height) || request2.height < GUEST_POPOVER_HEIGHT_MIN || request2.height > GUEST_POPOVER_HEIGHT_MAX || request2.side !== void 0 && !GUEST_POPOVER_SIDES.includes(request2.side) || request2.focus !== void 0 && request2.focus !== true && request2.focus !== false || !hasBoundedJsonTree(request2.data) || !isFiniteJson(request2.data))
        return false;
      return JSON.stringify(request2.data).length <= GUEST_POPOVER_DATA_MAX;
    } catch {
      return false;
    }
  };

  // node_modules/@openchamber/sdk/dist/navigation.js
  var GUEST_COMMIT_SHA = /^[0-9a-f]{7,64}$/i;
  var isGuestCommitSha = (value) => GUEST_COMMIT_SHA.test(value);
  var GUEST_WALKTHROUGH_BASE_MAX = 255;
  var guestNavigationCalls = (request2, nextId2, refuse) => ({
    openCommit: (sha) => isGuestCommitSha(sha) ? request2({ channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION, type: "open-commit", id: nextId2(), payload: { sha } }) : refuse("Commit id must be 7 to 64 hex characters."),
    openWalkthrough: ({ base }) => {
      const trimmed = base.trim();
      if (!trimmed || trimmed.length > GUEST_WALKTHROUGH_BASE_MAX)
        return refuse(`Base must contain 1 to ${GUEST_WALKTHROUGH_BASE_MAX} characters.`);
      return request2({ channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION, type: "open-walkthrough", id: nextId2(), payload: { base: trimmed } });
    }
  });

  // node_modules/@openchamber/sdk/dist/contract.js
  var GUEST_BLOCK_ANSWER_MAX = 2e3;
  var GUEST_FILE_STAT_KINDS = ["file", "directory", "other", "missing"];
  var isStartSessionResult = (value) => Boolean(value && "sessionId" in value);
  var isPromptResult = (value) => Boolean(value && "sent" in value && !("sessionId" in value));
  var GUEST_TOAST_MAX = 500;
  var GUEST_CLIPBOARD_TEXT_MAX = 32e3;
  var GUEST_COMPOSE_TEXT_MAX = 16e3;
  var GUEST_ATTACH_ID_MAX = 128;
  var GUEST_ATTACH_TITLE_MAX = 200;
  var GUEST_ATTACH_URL_MAX = 2e3;
  var GUEST_ATTACH_TEXT_MAX = 16e3;
  var GUEST_ATTACH_AUTHOR_MAX = 80;
  var GUEST_ATTACH_BRANCH_MAX = 200;
  var GUEST_ATTACH_DATA_MAX = 16e3;
  var GUEST_REQUEST_PATH_MAX = 2e3;
  var GUEST_REQUEST_TIMEOUT_MS = 2e4;
  var GUEST_FILE_PATH_MAX = 1024;
  var GUEST_FILE_CONTENT_MAX = 2e6;
  var GUEST_GENERATE_PROMPT_MAX = 64e3;
  var GUEST_GENERATE_SYSTEM_MAX = 8e3;
  var GUEST_GENERATE_OUTPUT_TOKENS_MAX = 4e3;
  var GUEST_GENERATE_TIMEOUT_MS = 96e4;
  var GUEST_GENERATE_LATE_KEEP_MS = 60 * 6e4;
  var GUEST_BADGE_MAX = 999;
  var GUEST_FRAME_HEIGHT_MAX = 1e4;
  var GUEST_RESOLVE_ERROR_MAX = 500;
  var HOST_REQUEST_ERROR_CODES = [
    "HOST_UNAVAILABLE",
    "HOST_TIMEOUT",
    "HOST_REJECTED",
    "DISCONNECTED",
    "DISABLED",
    "BAD_PATH",
    "NO_INTEGRATION",
    "NO_SERVICE",
    "SERVICE_FAILED",
    "REQUEST_FAILED",
    "RESPONSE_TOO_LARGE",
    "NO_SESSION",
    "SESSION_BUSY",
    "NOT_GRANTED",
    "NO_DIRECTORY",
    "NOT_FOUND",
    "FILE_TOO_LARGE",
    "DENIED",
    "NO_MODEL",
    "MODEL_FAILED",
    "UNSUPPORTED"
  ];
  var SERVICE_STATUS_VALUES = ["stopped", "starting", "ready", "failed"];
  var hostRequestErrorCodeSet = new Set(HOST_REQUEST_ERROR_CODES);
  var isHostRequestErrorCode = (value) => hostRequestErrorCodeSet.has(value);
  var resolveHostRequestErrorCode = (value) => value && isHostRequestErrorCode(value) ? value : "HOST_REJECTED";
  var isJsonValue = (value) => {
    if (value === void 0)
      return false;
    if (value === null || value === true || value === false)
      return true;
    if (String(value) === value)
      return true;
    if (Number(value) === value)
      return Number.isFinite(value);
    if (Array.isArray(value))
      return value.every(isJsonValue);
    if (Object(value) === value)
      return Object.values(value).every(isJsonValue);
    return false;
  };
  var isAttachData = (value) => isJsonValue(value) && JSON.stringify(value).length <= GUEST_ATTACH_DATA_MAX;
  var clampBranch = (value) => value?.trim().slice(0, GUEST_ATTACH_BRANCH_MAX) ?? "";
  var clampAttachRequest = (request2) => {
    const id = request2.id.trim().slice(0, GUEST_ATTACH_ID_MAX);
    const title = request2.title.trim().slice(0, GUEST_ATTACH_TITLE_MAX);
    const url = request2.url.trim().slice(0, GUEST_ATTACH_URL_MAX);
    const text = request2.text?.trim().slice(0, GUEST_ATTACH_TEXT_MAX);
    const author = request2.author?.trim().slice(0, GUEST_ATTACH_AUTHOR_MAX);
    const kind = request2.kind === "pull" ? "pull" : "issue";
    const next = {
      providerId: request2.providerId.trim(),
      id,
      title: title || id,
      url,
      kind
    };
    if (text) {
      next.text = text;
    }
    if (author) {
      next.author = author;
    }
    if (kind === "pull") {
      const head = clampBranch(request2.branches?.head);
      const base = clampBranch(request2.branches?.base);
      if (head && base) {
        next.branches = { head, base };
      }
    }
    if (isAttachData(request2.data)) {
      next.data = request2.data;
    }
    return next;
  };
  var clampStartSessionRequest = (request2) => {
    const next = clampAttachRequest(request2);
    if (request2.projectId)
      next.projectId = request2.projectId;
    if (request2.navigation)
      next.navigation = request2.navigation;
    if (request2.worktree) {
      next.worktree = request2.worktree;
    }
    return next;
  };
  var clampPromptRequest = (request2) => {
    const next = {
      text: request2.text.trim().slice(0, GUEST_COMPOSE_TEXT_MAX)
    };
    if (request2.send) {
      next.send = true;
    }
    return next;
  };
  var clampBadgeCount = (count) => {
    if (count === null || !Number.isFinite(count))
      return null;
    return Math.min(GUEST_BADGE_MAX, Math.max(0, Math.round(count)));
  };
  var clampFrameHeight = (height) => {
    if (!Number.isFinite(height))
      return 0;
    return Math.min(GUEST_FRAME_HEIGHT_MAX, Math.max(0, Math.ceil(height)));
  };
  var isGuestFilePath = (value) => value.length > 0 && value.length <= GUEST_FILE_PATH_MAX && !value.includes("\0") && !value.includes("\\");
  var isGuestRequestPath = (value) => {
    if (!value.startsWith("/") || value.includes("\0") || value.includes("\\") || value.includes("://")) {
      return false;
    }
    if (value.length > GUEST_REQUEST_PATH_MAX) {
      return false;
    }
    const segments = value.split("/");
    return !segments.some((segment) => segment === "." || segment === "..");
  };
  var serviceStatusSet = new Set(SERVICE_STATUS_VALUES);
  var isServiceStatusResult = (value) => Boolean(value && "status" in value && serviceStatusSet.has(String(value.status)) && !("body" in value));
  var isGuestRequestResult = (value) => Boolean(value && "status" in value && "body" in value && Number.isInteger(value.status));
  var isFileReadResult = (value) => Boolean(value && "content" in value && String(value.content) === value.content);
  var isFileWriteResult = (value) => Boolean(value && "written" in value && value.written === true);
  var isFileListResult = (value) => Boolean(value && "entries" in value && Array.isArray(value.entries));
  var fileStatKindSet = new Set(GUEST_FILE_STAT_KINDS);
  var isFileStatResult = (value) => Boolean(value && "kind" in value && "size" in value && fileStatKindSet.has(String(value.kind)) && Number.isFinite(value.size));
  var isGenerateResult = (value) => Boolean(value && "text" in value && String(value.text) === value.text && !("status" in value));
  var HOST_PUSH_TYPES = /* @__PURE__ */ new Set([
    "workspace",
    "shells",
    "ready",
    "directory",
    "session",
    "connection",
    "settings",
    "session-lifecycle",
    "item",
    "resolve",
    "action",
    "service-event",
    "status-control-event",
    "popover-closed",
    "file-open",
    "file-snapshot",
    "file-saved",
    "generate-late",
    "microphone-audio",
    "microphone-ended"
  ]);
  var asWireRecord = (data) => Object(data) === data ? data : null;
  var isNonEmptyString = (value) => String(value) === value && value.length > 0;
  var readResultMessage = (wire) => {
    if (!isNonEmptyString(wire.id))
      return null;
    if (wire.ok === true) {
      const message = {
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "result",
        id: wire.id,
        ok: true
      };
      if (Object(wire.payload) === wire.payload) {
        message.payload = wire.payload;
      }
      return message;
    }
    if (wire.ok === false && isNonEmptyString(wire.error)) {
      return {
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "result",
        id: wire.id,
        ok: false,
        error: wire.error,
        code: resolveHostRequestErrorCode(isNonEmptyString(wire.code) ? wire.code : void 0)
      };
    }
    return null;
  };
  var readHostMessage = (data) => {
    const wire = asWireRecord(data);
    if (!wire || wire.channel !== OPENCHAMBER_SDK_CHANNEL || wire.v !== OPENCHAMBER_SDK_API_VERSION)
      return null;
    if (wire.type === "result")
      return readResultMessage(wire);
    if (!HOST_PUSH_TYPES.has(String(wire.type)) || Object(wire.payload) !== wire.payload)
      return null;
    return wire;
  };

  // node_modules/@openchamber/sdk/dist/host.js
  var isKeyEvent = (event) => "key" in event && "metaKey" in event && "ctrlKey" in event;
  var isSaveShortcut = (event) => (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "s";
  var HostRequestError = class extends Error {
    code;
    constructor(code, message) {
      super(message);
      this.name = "HostRequestError";
      this.code = code;
    }
  };
  var rejectBadPath = () => Promise.reject(new HostRequestError("BAD_PATH", 'Request path must start with "/" and stay on the declared origin.'));
  var rejectBadFilePath = () => Promise.reject(new HostRequestError("BAD_PATH", `File path must be 1 to ${GUEST_FILE_PATH_MAX} characters without NUL or backslash.`));
  var deviceStorageScope = (options) => {
    if (options === void 0)
      return void 0;
    if (Object(options) !== options || Array.isArray(options) || options.scope !== void 0 && options.scope !== "instance" && options.scope !== "device") {
      throw new HostRequestError("HOST_REJECTED", 'Storage scope must be "instance" or "device".');
    }
    return options.scope === "device" ? "device" : void 0;
  };
  var nextId = (n) => {
    n.value += 1;
    return `oc-${n.value}`;
  };
  var connectHost = (options = {}) => {
    const target = options.target ?? ("window" in globalThis ? window : null);
    if (!target) {
      throw new HostRequestError("HOST_UNAVAILABLE", "No window. connectHost runs in a browser frame.");
    }
    const acceptSource = options.acceptSource ?? ((source) => source === target.parent);
    const requestTimeoutMs = options.requestTimeoutMs ?? GUEST_REQUEST_TIMEOUT_MS;
    const readyListeners = /* @__PURE__ */ new Set();
    const directoryListeners = /* @__PURE__ */ new Set();
    const sessionListeners = /* @__PURE__ */ new Set();
    const lifecycleListeners = /* @__PURE__ */ new Set();
    const connectionListeners = /* @__PURE__ */ new Set();
    const settingsListeners = /* @__PURE__ */ new Set();
    const itemListeners = /* @__PURE__ */ new Set();
    const blockListeners = /* @__PURE__ */ new Set();
    const serviceEventListeners = /* @__PURE__ */ new Set();
    const statusControlListeners = /* @__PURE__ */ new Set();
    const popoverClosedListeners = /* @__PURE__ */ new Set();
    const lateGenerateListeners = /* @__PURE__ */ new Set();
    const unclaimedLateGenerate = [];
    let resolveHandler = null;
    let actionHandler = null;
    const fileOpenListeners = /* @__PURE__ */ new Set();
    const fileSavedListeners = /* @__PURE__ */ new Set();
    let fileSnapshotHandler = null;
    let lastFile = null;
    let saveShortcutInstalled = false;
    const pending = /* @__PURE__ */ new Map();
    const workspaceListeners = /* @__PURE__ */ new Map();
    const shellsListeners = /* @__PURE__ */ new Map();
    let disposed = false;
    const ids = { value: 0 };
    let lastReady = null;
    let lastLifecycle = null;
    let popoverPointerActive = false;
    let popoverFocusActive = false;
    let popoverActivityReported = null;
    let microphone = null;
    const lifecycleFromSession = (session) => {
      if (!session)
        return null;
      return {
        sessionId: session.id,
        phase: session.busy ? "started" : "completed"
      };
    };
    const post = (message) => {
      target.parent.postMessage(message, "*");
    };
    const listenForLateGenerate = () => {
      if (disposed || target.parent === target || lateGenerateListeners.size === 0 || lastReady?.features?.lateGenerateResults !== true)
        return;
      post({ channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION, type: "generate-late-listen" });
    };
    const emit = (listeners2, value) => {
      for (const listener of listeners2) {
        try {
          listener(value);
        } catch (error) {
          console.error(error);
        }
      }
    };
    const onMessage = (event) => {
      if (!(event instanceof MessageEvent))
        return;
      if (!acceptSource(event.source))
        return;
      const message = readHostMessage(event.data);
      if (!message)
        return;
      if (message.type === "workspace") {
        const listener = workspaceListeners.get(message.payload.subscriptionId);
        if (listener)
          emit([listener], message.payload.snapshot);
        return;
      }
      if (message.type === "shells") {
        const listener = shellsListeners.get(message.payload.subscriptionId);
        if (listener)
          emit([listener], message.payload.snapshot);
        return;
      }
      if (message.type === "microphone-audio") {
        microphone?.queue.push(message.payload.samples);
        return;
      }
      if (message.type === "microphone-ended") {
        const open = microphone;
        if (!open)
          return;
        microphone = null;
        open.release();
        emit(open.endedListeners, message.payload.reason);
        return;
      }
      if (message.type === "ready") {
        lastReady = message.payload;
        lastLifecycle = lifecycleFromSession(message.payload.session);
        emit(readyListeners, message.payload);
        emit(directoryListeners, message.payload.directory);
        emit(sessionListeners, message.payload.session);
        if (lastLifecycle) {
          emit(lifecycleListeners, lastLifecycle);
        }
        emit(connectionListeners, message.payload.connection);
        emit(settingsListeners, message.payload.settings);
        emit(itemListeners, message.payload.item);
        if (message.payload.block)
          emit(blockListeners, message.payload.block);
        listenForLateGenerate();
        return;
      }
      if (message.type === "service-event") {
        emit(serviceEventListeners, message.payload);
        return;
      }
      if (message.type === "generate-late") {
        if (lateGenerateListeners.size === 0)
          unclaimedLateGenerate.push(message.payload);
        else
          emit(lateGenerateListeners, message.payload);
        return;
      }
      if (message.type === "directory") {
        if (lastReady) {
          lastReady = { ...lastReady, directory: message.payload.directory };
        }
        emit(directoryListeners, message.payload.directory);
        return;
      }
      if (message.type === "session") {
        if (lastReady) {
          lastReady = { ...lastReady, session: message.payload.session };
        }
        if (!message.payload.session) {
          lastLifecycle = null;
        } else if (lastLifecycle?.sessionId !== message.payload.session.id) {
          lastLifecycle = lifecycleFromSession(message.payload.session);
        }
        emit(sessionListeners, message.payload.session);
        return;
      }
      if (message.type === "session-lifecycle") {
        lastLifecycle = message.payload;
        emit(lifecycleListeners, message.payload);
        return;
      }
      if (message.type === "connection") {
        if (lastReady) {
          lastReady = { ...lastReady, connection: message.payload.connection };
        }
        emit(connectionListeners, message.payload.connection);
        return;
      }
      if (message.type === "settings") {
        if (lastReady) {
          lastReady = { ...lastReady, settings: message.payload.settings };
        }
        emit(settingsListeners, message.payload.settings);
        return;
      }
      if (message.type === "item") {
        if (lastReady) {
          lastReady = { ...lastReady, item: message.payload.item };
        }
        emit(itemListeners, message.payload.item);
        return;
      }
      if (message.type === "status-control-event") {
        emit(statusControlListeners, message.payload);
        return;
      }
      if (message.type === "popover-closed") {
        emit(popoverClosedListeners, message.payload);
        return;
      }
      if (message.type === "action") {
        const answer = (payload) => {
          if (!disposed)
            post({
              channel: OPENCHAMBER_SDK_CHANNEL,
              v: OPENCHAMBER_SDK_API_VERSION,
              type: "action-result",
              id: message.id,
              payload
            });
        };
        const handler = actionHandler;
        if (!handler) {
          answer({ ok: false, error: "This extension does not handle background actions." });
          return;
        }
        Promise.resolve().then(() => handler(message.payload)).then(() => answer({ ok: true }), (error) => {
          const text = (error instanceof Error ? error.message : String(error)).trim();
          answer({ ok: false, error: (text || "Action failed.").slice(0, GUEST_RESOLVE_ERROR_MAX) });
        });
        return;
      }
      if (message.type === "file-open") {
        const next = message.payload;
        if (lastFile && sameFileEditorDocument(lastFile, next))
          return;
        lastFile = next;
        emit(fileOpenListeners, message.payload);
        return;
      }
      if (message.type === "file-saved") {
        emit(fileSavedListeners, message.payload.version);
        return;
      }
      if (message.type === "file-snapshot") {
        const answer = (payload) => {
          if (!disposed)
            post({
              channel: OPENCHAMBER_SDK_CHANNEL,
              v: OPENCHAMBER_SDK_API_VERSION,
              type: "file-snapshot-result",
              id: message.id,
              payload
            });
        };
        const fail = (text) => answer({ error: (text.trim() || "Could not read the edited file.").slice(0, GUEST_RESOLVE_ERROR_MAX) });
        const handler = fileSnapshotHandler;
        if (!handler) {
          fail("This extension does not edit files.");
          return;
        }
        Promise.resolve().then(() => handler(message.payload.purpose)).then((snapshot) => {
          if (fileEditorPayloadSize(snapshot) > GUEST_FILE_EDITOR_CONTENT_MAX) {
            fail(`The file is over ${GUEST_FILE_EDITOR_CONTENT_MAX} ${"bytes" in snapshot ? "bytes" : "characters"}.`);
            return;
          }
          if (snapshot.version.length > GUEST_FILE_EDITOR_VERSION_MAX) {
            fail(`The snapshot version is over ${GUEST_FILE_EDITOR_VERSION_MAX} characters.`);
            return;
          }
          answer({ snapshot: "bytes" in snapshot ? { bytes: snapshot.bytes, version: snapshot.version } : { content: snapshot.content, version: snapshot.version } });
        }, (error) => fail(error instanceof Error ? error.message : String(error)));
        return;
      }
      if (message.type === "resolve") {
        const answer = (payload) => {
          post({
            channel: OPENCHAMBER_SDK_CHANNEL,
            v: OPENCHAMBER_SDK_API_VERSION,
            type: "resolve-result",
            id: message.id,
            payload
          });
        };
        const handler = resolveHandler;
        if (!handler) {
          answer({ error: "This extension does not resolve commands." });
          return;
        }
        Promise.resolve().then(() => handler(message.payload)).then((item) => answer({ item: item ? clampAttachRequest(item) : null }), (error) => {
          const text = (error instanceof Error ? error.message : String(error)).trim();
          answer({ error: (text || "Command failed.").slice(0, GUEST_RESOLVE_ERROR_MAX) });
        });
        return;
      }
      const waiter = pending.get(message.id);
      if (!waiter)
        return;
      clearTimeout(waiter.timer);
      pending.delete(message.id);
      if (message.ok) {
        waiter.resolve(message.payload);
        return;
      }
      waiter.reject(new HostRequestError(message.code, message.error));
    };
    target.addEventListener("message", onMessage);
    post({
      channel: OPENCHAMBER_SDK_CHANNEL,
      v: OPENCHAMBER_SDK_API_VERSION,
      type: "hello"
    });
    const send = (message, timeoutMs = requestTimeoutMs) => {
      if (disposed || target.parent === target) {
        return Promise.reject(new HostRequestError("HOST_UNAVAILABLE", "No host frame. This page is not in an iframe."));
      }
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(message.id);
          reject(new HostRequestError("HOST_TIMEOUT", "Host did not answer in time."));
        }, timeoutMs);
        pending.set(message.id, { resolve, reject, timer });
        post(message);
      });
    };
    const request2 = (message) => send(message).then(() => void 0);
    const envelope = { channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION };
    const notify = (message) => {
      if (!disposed && target.parent !== target)
        post(message);
    };
    const requestFileSave = () => notify({ ...envelope, type: "file-save" });
    const postMicrophoneClose = () => {
      if (!disposed && target.parent !== target)
        post({ ...envelope, type: "microphone-close", id: nextId(ids) });
    };
    const openMicrophone = async () => {
      if (microphone)
        throw new HostRequestError("HOST_REJECTED", "The microphone is already open in this frame.");
      if (lastReady?.features?.microphone !== true) {
        throw new HostRequestError("UNSUPPORTED", "This OpenChamber cannot share the microphone with extensions.");
      }
      const AudioContextCtor = globalThis.AudioContext;
      if (typeof AudioContextCtor !== "function")
        throw new HostRequestError("UNSUPPORTED", "This frame has no Web Audio.");
      const context = new AudioContextCtor();
      if (context.sampleRate < GUEST_MICROPHONE_SAMPLE_RATE_MIN || context.sampleRate > GUEST_MICROPHONE_SAMPLE_RATE_MAX) {
        void context.close().catch(() => void 0);
        throw new HostRequestError("UNSUPPORTED", `Audio at ${context.sampleRate} Hz is not supported.`);
      }
      const resumed = context.state === "suspended" ? context.resume().catch(() => void 0) : void 0;
      const queue = createSampleQueue(Math.round(context.sampleRate / 4));
      const processor = context.createScriptProcessor(1024, 1, 1);
      processor.onaudioprocess = (event) => queue.pull(event.outputBuffer.getChannelData(0));
      const destination = context.createMediaStreamDestination();
      processor.connect(destination);
      const endedListeners = /* @__PURE__ */ new Set();
      const open = {
        queue,
        endedListeners,
        release: () => {
          processor.onaudioprocess = null;
          processor.disconnect();
          queue.clear();
          for (const track2 of destination.stream.getTracks())
            track2.stop();
          void context.close().catch(() => void 0);
        }
      };
      microphone = open;
      try {
        const result = await send({ ...envelope, type: "microphone-open", id: nextId(ids), payload: { sampleRate: context.sampleRate } }, GUEST_MICROPHONE_OPEN_TIMEOUT_MS);
        if (!result || !("opened" in result) || result.opened !== true) {
          throw new HostRequestError("HOST_REJECTED", "Host did not open the microphone.");
        }
        await resumed;
        if (microphone !== open)
          throw new HostRequestError("DISCONNECTED", "The microphone closed while it was opening.");
      } catch (error) {
        if (microphone === open)
          microphone = null;
        open.release();
        postMicrophoneClose();
        throw error;
      }
      return {
        stream: destination.stream,
        close: () => {
          if (microphone !== open)
            return;
          microphone = null;
          open.release();
          postMicrophoneClose();
        },
        onEnded: (listener) => {
          endedListeners.add(listener);
          return () => {
            endedListeners.delete(listener);
          };
        }
      };
    };
    const onSaveShortcut = (event) => {
      if (!isKeyEvent(event) || !isSaveShortcut(event))
        return;
      event.preventDefault();
      requestFileSave();
    };
    const onPopoverEscape = (event) => {
      if (!isKeyEvent(event) || event.key !== "Escape" || lastReady?.surface !== "popover" || !lastReady.popover)
        return;
      event.preventDefault();
      void closePopover(lastReady.popover.id, "escape").catch(() => void 0);
    };
    const reportPopoverActivity = () => {
      const popover = lastReady?.surface === "popover" ? lastReady.popover : void 0;
      if (!popover)
        return;
      const active2 = popoverPointerActive || popoverFocusActive;
      if (popoverActivityReported === active2)
        return;
      popoverActivityReported = active2;
      void setPopoverAnchorActive(popover.id, active2).catch(() => void 0);
    };
    const onPopoverPointerOver = () => {
      if (lastReady?.surface !== "popover" || popoverPointerActive)
        return;
      popoverPointerActive = true;
      reportPopoverActivity();
    };
    const onPopoverPointerOut = (event) => {
      if (lastReady?.surface !== "popover" || event.relatedTarget !== null || !popoverPointerActive)
        return;
      popoverPointerActive = false;
      reportPopoverActivity();
    };
    const onPopoverFocus = () => {
      if (lastReady?.surface !== "popover" || popoverFocusActive)
        return;
      popoverFocusActive = true;
      reportPopoverActivity();
    };
    const onPopoverBlur = () => {
      if (lastReady?.surface !== "popover" || !popoverFocusActive)
        return;
      popoverFocusActive = false;
      reportPopoverActivity();
    };
    const requireIdentity = (value, maximum = 1024) => {
      if (!value.trim() || value.length > maximum)
        throw new HostRequestError("HOST_REJECTED", `Identity must contain 1 to ${maximum} characters.`);
    };
    const readWorkspace = async (query) => {
      if (query.kind !== "projects")
        requireIdentity(query.projectId);
      const result = await send({ ...envelope, type: "workspace-read", id: nextId(ids), payload: query });
      if (!result || !("kind" in result) || !("state" in result) || result.kind !== query.kind) {
        throw new HostRequestError("HOST_REJECTED", "Host did not return workspace data.");
      }
      return result;
    };
    const subscribeWorkspace = async (query, listener) => {
      if (query.kind !== "projects")
        requireIdentity(query.projectId);
      const subscriptionId = nextId(ids);
      workspaceListeners.set(subscriptionId, listener);
      try {
        await request2({ ...envelope, type: "workspace-subscribe", id: nextId(ids), payload: { subscriptionId, query } });
      } catch (error) {
        workspaceListeners.delete(subscriptionId);
        if (!disposed)
          post({ ...envelope, type: "workspace-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
        throw error;
      }
      return () => {
        if (!workspaceListeners.delete(subscriptionId) || disposed)
          return;
        post({ ...envelope, type: "workspace-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
      };
    };
    const subscribeShells = async (scope, listener) => {
      if (scope.kind === "session")
        requireIdentity(scope.sessionId);
      if (scope.kind === "project")
        requireIdentity(scope.projectId);
      const subscriptionId = nextId(ids);
      shellsListeners.set(subscriptionId, listener);
      try {
        await request2({ ...envelope, type: "shells-subscribe", id: nextId(ids), payload: { subscriptionId, scope } });
      } catch (error) {
        shellsListeners.delete(subscriptionId);
        if (!disposed)
          post({ ...envelope, type: "shells-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
        throw error;
      }
      return () => {
        if (!shellsListeners.delete(subscriptionId) || disposed)
          return;
        post({ ...envelope, type: "shells-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
      };
    };
    const storage = async (payload) => {
      if ("key" in payload && (payload.key.length === 0 || payload.key.length > GUEST_STORAGE_KEY_MAX)) {
        throw new HostRequestError("HOST_REJECTED", "Storage key must contain 1 to 128 characters.");
      }
      if (payload.op === "set" && !isJsonValue(payload.value)) {
        throw new HostRequestError("HOST_REJECTED", "Storage values must be JSON.");
      }
      if (payload.op === "set" && new TextEncoder().encode(JSON.stringify(payload.value)).length > GUEST_STORAGE_VALUE_BYTES) {
        throw new HostRequestError("HOST_REJECTED", "Storage value exceeds 64 KiB.");
      }
      if (payload.scope === "device" && lastReady?.features?.deviceStorage !== true) {
        throw new HostRequestError("UNSUPPORTED", "This host does not support device storage.");
      }
      const result = await send({ ...envelope, type: "storage", id: nextId(ids), payload });
      if (!result || !("storage" in result) || result.op !== payload.op)
        throw new HostRequestError("HOST_REJECTED", "Host did not return storage data.");
      return result;
    };
    const closePopover = (id, reason) => lastReady?.features?.popovers !== true && !(lastReady?.surface === "popover" && lastReady.popover?.id === id) ? Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support popovers.")) : request2({ ...envelope, type: "popover-close", id: nextId(ids), payload: reason ? { id, reason } : { id } });
    const setPopoverAnchorActive = (id, active2) => lastReady?.features?.popovers !== true && !(lastReady?.surface === "popover" && lastReady.popover?.id === id) ? Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support popovers.")) : request2({ ...envelope, type: "popover-anchor", id: nextId(ids), payload: { id, active: active2 } });
    target.addEventListener("keydown", onPopoverEscape, true);
    target.addEventListener("pointerover", onPopoverPointerOver);
    target.addEventListener("pointermove", onPopoverPointerOver);
    target.addEventListener("pointerout", onPopoverPointerOut);
    target.addEventListener("focus", onPopoverFocus);
    target.addEventListener("blur", onPopoverBlur);
    return {
      onAction: (handler) => {
        actionHandler = handler;
        return () => {
          if (actionHandler === handler)
            actionHandler = null;
        };
      },
      listProjects: async () => {
        const result = await readWorkspace({ kind: "projects" });
        if (result.kind !== "projects")
          throw new HostRequestError("HOST_REJECTED", "Expected projects.");
        return result;
      },
      listWorktrees: async (projectId) => {
        const result = await readWorkspace({ kind: "worktrees", projectId });
        if (result.kind !== "worktrees")
          throw new HostRequestError("HOST_REJECTED", "Expected worktrees.");
        return result;
      },
      listSessions: async (projectId) => {
        const result = await readWorkspace({ kind: "sessions", projectId });
        if (result.kind !== "sessions")
          throw new HostRequestError("HOST_REJECTED", "Expected sessions.");
        return result;
      },
      onProjects: (listener) => subscribeWorkspace({ kind: "projects" }, (snapshot) => {
        if (snapshot.kind === "projects")
          listener(snapshot);
      }),
      onWorktrees: (projectId, listener) => subscribeWorkspace({ kind: "worktrees", projectId }, (snapshot) => {
        if (snapshot.kind === "worktrees")
          listener(snapshot);
      }),
      onSessions: (projectId, listener) => subscribeWorkspace({ kind: "sessions", projectId }, (snapshot) => {
        if (snapshot.kind === "sessions")
          listener(snapshot);
      }),
      onRunningShells: (scope, listener) => subscribeShells(scope, listener),
      readShellOutput: async (shellId, options2) => {
        requireIdentity(shellId, GUEST_SHELL_ID_MAX);
        const cursor = options2?.cursor;
        if (cursor !== void 0 && (!Number.isInteger(cursor) || cursor < 0)) {
          throw new HostRequestError("HOST_REJECTED", "Shell output cursor must be a non-negative integer.");
        }
        const tailBytes = options2?.tailBytes;
        if (tailBytes !== void 0 && (!Number.isInteger(tailBytes) || tailBytes < 1 || tailBytes > GUEST_SHELL_OUTPUT_TAIL_MAX)) {
          throw new HostRequestError("HOST_REJECTED", `Shell output tailBytes must be an integer between 1 and ${GUEST_SHELL_OUTPUT_TAIL_MAX}.`);
        }
        const result = await send({ ...envelope, type: "shell-output", id: nextId(ids), payload: { shellId, cursor, tailBytes } });
        const output = result;
        if (!output || typeof output.output !== "string" || !Number.isFinite(output.cursor)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return shell output.");
        }
        return output;
      },
      stopShell: async (shellId) => {
        requireIdentity(shellId, GUEST_SHELL_ID_MAX);
        const result = await send({ ...envelope, type: "shell-stop", id: nextId(ids), payload: { shellId } });
        if (result?.stopped !== true)
          throw new HostRequestError("HOST_REJECTED", "Host did not stop the shell.");
        return { stopped: true };
      },
      openSession: async (sessionId) => {
        requireIdentity(sessionId);
        await request2({ ...envelope, type: "open-session", id: nextId(ids), payload: { sessionId } });
      },
      storage: {
        get: async (key, options2) => {
          const scope = deviceStorageScope(options2);
          const payload = { op: "get", key };
          if (scope)
            payload.scope = scope;
          const result = await storage(payload);
          return result.op === "get" && result.found ? result.value : void 0;
        },
        set: async (key, value, options2) => {
          const scope = deviceStorageScope(options2);
          const payload = { op: "set", key, value };
          if (scope)
            payload.scope = scope;
          await storage(payload);
        },
        delete: async (key, options2) => {
          const scope = deviceStorageScope(options2);
          const payload = { op: "delete", key };
          if (scope)
            payload.scope = scope;
          await storage(payload);
        },
        keys: async (options2) => {
          const scope = deviceStorageScope(options2);
          const payload = { op: "keys" };
          if (scope)
            payload.scope = scope;
          const result = await storage(payload);
          if (result.op !== "keys")
            throw new HostRequestError("HOST_REJECTED", "Expected storage keys.");
          return result.keys;
        }
      },
      onReady: (listener) => {
        readyListeners.add(listener);
        if (lastReady)
          listener(lastReady);
        return () => {
          readyListeners.delete(listener);
        };
      },
      onDirectory: (listener) => {
        directoryListeners.add(listener);
        if (lastReady)
          listener(lastReady.directory);
        return () => {
          directoryListeners.delete(listener);
        };
      },
      onSession: (listener) => {
        sessionListeners.add(listener);
        if (lastReady)
          listener(lastReady.session);
        return () => {
          sessionListeners.delete(listener);
        };
      },
      onSessionLifecycle: (listener) => {
        lifecycleListeners.add(listener);
        if (lastLifecycle)
          listener(lastLifecycle);
        return () => {
          lifecycleListeners.delete(listener);
        };
      },
      onConnection: (listener) => {
        connectionListeners.add(listener);
        if (lastReady)
          listener(lastReady.connection);
        return () => {
          connectionListeners.delete(listener);
        };
      },
      onSettings: (listener) => {
        settingsListeners.add(listener);
        if (lastReady)
          listener(lastReady.settings);
        return () => {
          settingsListeners.delete(listener);
        };
      },
      onItem: (listener) => {
        itemListeners.add(listener);
        if (lastReady)
          listener(lastReady.item);
        return () => {
          itemListeners.delete(listener);
        };
      },
      onBlock: (listener) => {
        blockListeners.add(listener);
        if (lastReady?.block)
          listener(lastReady.block);
        return () => {
          blockListeners.delete(listener);
        };
      },
      onServiceEvent: (listener) => {
        serviceEventListeners.add(listener);
        return () => {
          serviceEventListeners.delete(listener);
        };
      },
      onStatusControl: (listener) => {
        statusControlListeners.add(listener);
        return () => {
          statusControlListeners.delete(listener);
        };
      },
      onPopoverClosed: (listener) => {
        popoverClosedListeners.add(listener);
        return () => {
          popoverClosedListeners.delete(listener);
        };
      },
      setStatusControls: (controls) => {
        if (lastReady?.features?.statusControls !== true) {
          return Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support status controls."));
        }
        if (!isGuestStatusControls(controls)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", "Status controls must have unique bounded ids and valid selected options."));
        }
        return request2({ ...envelope, type: "status-controls", id: nextId(ids), payload: { controls } });
      },
      openPopover: (payload) => {
        if (lastReady?.features?.popovers !== true) {
          return Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support popovers."));
        }
        if (!isGuestPopoverRequest(payload)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", "Popover requests need bounded geometry and JSON data."));
        }
        return request2({ ...envelope, type: "popover-open", id: nextId(ids), payload });
      },
      closePopover,
      setPopoverAnchorActive,
      onResolve: (handler) => {
        resolveHandler = handler;
        return () => {
          if (resolveHandler === handler)
            resolveHandler = null;
        };
      },
      toast: (payload) => {
        const message = payload.message.trim();
        if (!message || message.length > GUEST_TOAST_MAX) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", `Toast message must contain 1 to ${GUEST_TOAST_MAX} characters.`));
        }
        if (payload.copy && payload.copy !== true && (!payload.copy.text.length || payload.copy.text.length > GUEST_CLIPBOARD_TEXT_MAX)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", `Toast copy text must contain 1 to ${GUEST_CLIPBOARD_TEXT_MAX} characters.`));
        }
        return request2({
          channel: OPENCHAMBER_SDK_CHANNEL,
          v: OPENCHAMBER_SDK_API_VERSION,
          type: "toast",
          id: nextId(ids),
          payload: { ...payload, message }
        });
      },
      openUrl: (url) => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "open-url",
        id: nextId(ids),
        payload: { url }
      }),
      ...guestNavigationCalls(request2, () => nextId(ids), (message) => Promise.reject(new HostRequestError("HOST_REJECTED", message))),
      answerBlock: (text) => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "block-answer",
        id: nextId(ids),
        payload: { text: text.trim().slice(0, GUEST_BLOCK_ANSWER_MAX) }
      }),
      openSurface: (surfaceId) => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "open-surface",
        id: nextId(ids),
        payload: { surfaceId }
      }),
      writeClipboard: (text) => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "clipboard-write",
        id: nextId(ids),
        payload: { text }
      }),
      compose: (payload) => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "compose",
        id: nextId(ids),
        payload
      }),
      attach: (payload) => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "attach",
        id: nextId(ids),
        payload: clampAttachRequest(payload)
      }),
      startSession: async (payload) => {
        if (payload.projectId !== void 0)
          requireIdentity(payload.projectId);
        const worktree = payload.worktree;
        if (worktree && worktree !== true) {
          if (worktree.kind === "existing")
            requireIdentity(worktree.directory);
          else {
            if (worktree.name !== void 0)
              requireIdentity(worktree.name, 200);
            if (worktree.baseBranch !== void 0)
              requireIdentity(worktree.baseBranch, 200);
          }
        }
        const result = await send({
          channel: OPENCHAMBER_SDK_CHANNEL,
          v: OPENCHAMBER_SDK_API_VERSION,
          type: "start-session",
          id: nextId(ids),
          payload: clampStartSessionRequest(payload)
        }, options.requestTimeoutMs ?? 18e4);
        if (!isStartSessionResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return a session.");
        }
        return result;
      },
      prompt: (payload) => send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "prompt",
        id: nextId(ids),
        payload: clampPromptRequest(payload)
      }).then((result) => {
        if (!isPromptResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return a prompt result.");
        }
        return result;
      }),
      sessionLink: (payload) => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "session-link",
        id: nextId(ids),
        payload: clampAttachRequest(payload)
      }),
      close: () => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "close",
        id: nextId(ids)
      }),
      oauthStart: () => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "oauth-start",
        id: nextId(ids)
      }),
      oauthDisconnect: () => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "oauth-disconnect",
        id: nextId(ids)
      }),
      request: (payload) => (isGuestRequestPath(payload.path) ? send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "request",
        id: nextId(ids),
        payload
      }) : rejectBadPath()).then((result) => {
        if (!isGuestRequestResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host request result was empty.");
        }
        return result;
      }),
      serviceRequest: (payload) => (isGuestRequestPath(payload.path) ? send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "service-request",
        id: nextId(ids),
        payload
      }) : rejectBadPath()).then((result) => {
        if (!isGuestRequestResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host service request result was empty.");
        }
        return result;
      }),
      serviceStatus: () => send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "service-status",
        id: nextId(ids)
      }).then((result) => {
        if (!isServiceStatusResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return service status.");
        }
        return result;
      }),
      readFile: (path) => (isGuestFilePath(path) ? send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "file-read",
        id: nextId(ids),
        payload: { path }
      }) : rejectBadFilePath()).then((result) => {
        if (!isFileReadResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return file content.");
        }
        return result;
      }),
      writeFile: (path, content) => {
        if (!isGuestFilePath(path)) {
          return rejectBadFilePath();
        }
        if (content.length > GUEST_FILE_CONTENT_MAX) {
          return Promise.reject(new HostRequestError("FILE_TOO_LARGE", `Content is over ${GUEST_FILE_CONTENT_MAX} characters.`));
        }
        return send({
          channel: OPENCHAMBER_SDK_CHANNEL,
          v: OPENCHAMBER_SDK_API_VERSION,
          type: "file-write",
          id: nextId(ids),
          payload: { path, content }
        }).then((result) => {
          if (!isFileWriteResult(result)) {
            throw new HostRequestError("HOST_REJECTED", "Host did not confirm the write.");
          }
          return result;
        });
      },
      listDir: (path) => (isGuestFilePath(path) ? send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "file-list",
        id: nextId(ids),
        payload: { path }
      }) : rejectBadFilePath()).then((result) => {
        if (!isFileListResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return directory entries.");
        }
        return result;
      }),
      stat: (path) => (isGuestFilePath(path) ? send({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "file-stat",
        id: nextId(ids),
        payload: { path }
      }) : rejectBadFilePath()).then((result) => {
        if (!isFileStatResult(result)) {
          throw new HostRequestError("HOST_REJECTED", "Host did not return file status.");
        }
        return result;
      }),
      generate: (input) => {
        const prompt = input.prompt.trim();
        const system = input.system?.trim();
        if (prompt.length === 0 || prompt.length > GUEST_GENERATE_PROMPT_MAX) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", `Prompt must be 1 to ${GUEST_GENERATE_PROMPT_MAX} characters.`));
        }
        if (system !== void 0 && (system.length === 0 || system.length > GUEST_GENERATE_SYSTEM_MAX)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", `System prompt must be 1 to ${GUEST_GENERATE_SYSTEM_MAX} characters.`));
        }
        const maxOutputTokens = input.maxOutputTokens === void 0 ? void 0 : Math.min(GUEST_GENERATE_OUTPUT_TOKENS_MAX, Math.max(1, Math.floor(input.maxOutputTokens)));
        if (maxOutputTokens !== void 0 && !Number.isFinite(maxOutputTokens)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", "maxOutputTokens must be a number."));
        }
        const payload = { prompt };
        if (system !== void 0)
          payload.system = system;
        if (maxOutputTokens !== void 0)
          payload.maxOutputTokens = maxOutputTokens;
        return send({
          channel: OPENCHAMBER_SDK_CHANNEL,
          v: OPENCHAMBER_SDK_API_VERSION,
          type: "generate",
          id: nextId(ids),
          payload
        }, options.requestTimeoutMs ?? GUEST_GENERATE_TIMEOUT_MS).then((result) => {
          if (!isGenerateResult(result)) {
            throw new HostRequestError("HOST_REJECTED", "Host did not return generated text.");
          }
          return result;
        });
      },
      onLateGenerateResult: (listener) => {
        lateGenerateListeners.add(listener);
        for (const result of unclaimedLateGenerate.splice(0))
          emit([listener], result);
        listenForLateGenerate();
        return () => {
          lateGenerateListeners.delete(listener);
        };
      },
      openMicrophone,
      setBadge: (count) => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "badge",
        id: nextId(ids),
        payload: { count: clampBadgeCount(count) }
      }),
      setHeight: (height) => request2({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "resize",
        id: nextId(ids),
        payload: { height: clampFrameHeight(height) }
      }),
      onFileOpen: (listener) => {
        fileOpenListeners.add(listener);
        if (!saveShortcutInstalled) {
          saveShortcutInstalled = true;
          target.addEventListener("keydown", onSaveShortcut, true);
        }
        if (lastFile)
          listener(lastFile);
        return () => {
          fileOpenListeners.delete(listener);
        };
      },
      onFileSnapshot: (handler) => {
        fileSnapshotHandler = handler;
        return () => {
          if (fileSnapshotHandler === handler)
            fileSnapshotHandler = null;
        };
      },
      onFileSaved: (listener) => {
        fileSavedListeners.add(listener);
        return () => {
          fileSavedListeners.delete(listener);
        };
      },
      reportFileChange: (change) => notify({ ...envelope, type: "file-change", payload: { dirty: change.dirty, edited: change.edited } }),
      requestFileSave,
      reportFileUnsupported: () => notify({ ...envelope, type: "file-unsupported" }),
      dispose: () => {
        for (const subscriptionId of workspaceListeners.keys()) {
          post({ ...envelope, type: "workspace-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
        }
        workspaceListeners.clear();
        for (const subscriptionId of shellsListeners.keys()) {
          post({ ...envelope, type: "shells-unsubscribe", id: nextId(ids), payload: { subscriptionId } });
        }
        shellsListeners.clear();
        if (microphone) {
          postMicrophoneClose();
          microphone.release();
          microphone = null;
        }
        disposed = true;
        resolveHandler = null;
        actionHandler = null;
        fileSnapshotHandler = null;
        fileOpenListeners.clear();
        fileSavedListeners.clear();
        if (saveShortcutInstalled)
          target.removeEventListener("keydown", onSaveShortcut, true);
        target.removeEventListener("message", onMessage);
        target.removeEventListener("keydown", onPopoverEscape, true);
        target.removeEventListener("pointerover", onPopoverPointerOver);
        target.removeEventListener("pointermove", onPopoverPointerOver);
        target.removeEventListener("pointerout", onPopoverPointerOut);
        target.removeEventListener("focus", onPopoverFocus);
        target.removeEventListener("blur", onPopoverBlur);
        for (const waiter of pending.values()) {
          clearTimeout(waiter.timer);
          waiter.reject(new HostRequestError("HOST_UNAVAILABLE", "Host client was disposed."));
        }
        pending.clear();
        readyListeners.clear();
        directoryListeners.clear();
        sessionListeners.clear();
        lifecycleListeners.clear();
        connectionListeners.clear();
        settingsListeners.clear();
        itemListeners.clear();
        blockListeners.clear();
        serviceEventListeners.clear();
        statusControlListeners.clear();
        popoverClosedListeners.clear();
        lateGenerateListeners.clear();
        unclaimedLateGenerate.length = 0;
      }
    };
  };

  // node_modules/@openchamber/sdk/dist/service-providers.js
  var BROWSER_CONTROL_ACTIONS = [
    "browser.open",
    "browser.snapshot",
    "browser.click",
    "browser.type",
    "browser.select",
    "browser.scroll",
    "browser.back",
    "browser.forward",
    "browser.inspect",
    "browser.capture",
    "browser.resize",
    "browser.close"
  ];
  var BROWSER_PROVIDER_IDLE_MS = 10 * 6e4;
  var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
  var SOURCE_CONTROL_PROVIDER_IDLE_MS = 10 * 6e4;
  var NOTIFICATIONS_PROVIDER_IDLE_MS = 10 * 6e4;
  var TRACKER_PROVIDER_IDLE_MS = 10 * 6e4;
  var QUOTA_PROVIDER_IDLE_MS = 10 * 6e4;

  // node_modules/@openchamber/sdk/dist/service-surface.js
  var SURFACE_CONTROLLERS = ["none", "agent", "user"];
  var CONTROLLERS = new Set(SURFACE_CONTROLLERS);

  // node_modules/@openchamber/sdk/dist/ui/theme.js
  var TOKEN_VARS = [
    ["--oc-bg", "background"],
    ["--oc-elevated", "elevated"],
    ["--oc-fg", "foreground"],
    ["--oc-muted", "muted"],
    ["--oc-subtle", "subtle"],
    ["--oc-border", "border"],
    ["--oc-hover", "hover"],
    ["--oc-selection", "selection"],
    ["--oc-focus", "focus"],
    ["--oc-primary", "primary"],
    ["--oc-muted-surface", "mutedSurface"],
    ["--oc-elevated-fg", "elevatedForeground"],
    ["--oc-active", "active"],
    ["--oc-selection-fg", "selectionForeground"],
    ["--oc-primary-fg", "primaryForeground"],
    ["--oc-primary-text", "primaryText"],
    ["--oc-success-text", "successText"],
    ["--oc-warning-text", "warningText"],
    ["--oc-error-text", "errorText"],
    ["--oc-info-text", "infoText"],
    ["--oc-success", "success"],
    ["--oc-warning", "warning"],
    ["--oc-error", "error"],
    ["--oc-info", "info"],
    ["--oc-font", "font"],
    ["--oc-mono", "mono"],
    ["--oc-radius", "radius"],
    ["--surface-background", "background"],
    ["--surface-elevated", "elevated"],
    ["--surface-foreground", "foreground"],
    ["--surface-muted-foreground", "muted"],
    ["--surface-subtle", "subtle"],
    ["--interactive-border", "border"],
    ["--interactive-hover", "hover"],
    ["--interactive-selection", "selection"],
    ["--interactive-focus-ring", "focus"],
    ["--primary", "primary"],
    ["--surface-muted", "mutedSurface"],
    ["--surface-elevated-foreground", "elevatedForeground"],
    ["--interactive-active", "active"],
    ["--interactive-selection-foreground", "selectionForeground"],
    ["--primary-foreground", "primaryForeground"],
    ["--primary-text", "primaryText"],
    ["--success-text", "successText"],
    ["--warning-text", "warningText"],
    ["--error-text", "errorText"],
    ["--info-text", "infoText"],
    ["--status-success", "success"],
    ["--status-warning", "warning"],
    ["--status-error", "error"],
    ["--status-info", "info"],
    ["--font-sans", "font"],
    ["--font-mono", "mono"],
    ["--radius", "radius"]
  ];
  var SYNTAX_TOKEN_VARS = [
    ["--oc-syntax-keyword", "--syntax-keyword", "syntaxKeyword"],
    ["--oc-syntax-string", "--syntax-string", "syntaxString"],
    ["--oc-syntax-number", "--syntax-number", "syntaxNumber"],
    ["--oc-syntax-function", "--syntax-function", "syntaxFunction"],
    ["--oc-syntax-type", "--syntax-type", "syntaxType"],
    ["--oc-syntax-comment", "--syntax-comment", "syntaxComment"],
    ["--oc-syntax-variable", "--syntax-variable", "syntaxVariable"],
    ["--oc-syntax-operator", "--syntax-operator", "syntaxOperator"]
  ];
  var applyHostTheme = (theme, root2) => {
    root2.style.colorScheme = theme.mode;
    for (const [name, key] of TOKEN_VARS) {
      root2.style.setProperty(name, theme.tokens[key]);
    }
    for (const [alias, hostName, key] of SYNTAX_TOKEN_VARS) {
      const value = theme.tokens[key] ?? "";
      root2.style.setProperty(alias, value);
      root2.style.setProperty(hostName, value);
    }
    root2.style.setProperty("font-family", theme.tokens.font);
    root2.style.setProperty("font-size", theme.tokens.fontSize ?? "0.875rem");
    root2.style.setProperty("line-height", "1.45");
    root2.style.setProperty("color", theme.tokens.foreground);
  };
  var applyHostReady = (ctx, root2) => {
    applyHostTheme(ctx.theme, root2);
    if (root2.dataset) {
      root2.dataset.ocSurface = ctx.surface;
      root2.dataset.ocTheme = ctx.theme.mode;
    }
  };

  // node_modules/@openchamber/sdk/dist/ui/style.js
  var OC_ALIAS = {
    "surface-background": "bg",
    "surface-elevated": "elevated",
    "surface-elevated-foreground": "elevated-fg",
    "surface-foreground": "fg",
    "surface-muted-foreground": "muted",
    "surface-muted": "muted-surface",
    "surface-subtle": "subtle",
    "interactive-border": "border",
    "interactive-hover": "hover",
    "interactive-active": "active",
    "interactive-selection": "selection",
    "interactive-selection-foreground": "selection-fg",
    "interactive-focus-ring": "focus",
    "primary": "primary",
    "primary-foreground": "primary-fg",
    "primary-text": "primary-text",
    "success-text": "success-text",
    "warning-text": "warning-text",
    "error-text": "error-text",
    "info-text": "info-text",
    "status-success": "success",
    "status-warning": "warning",
    "status-error": "error",
    "status-info": "info",
    "font-sans": "font",
    "font-mono": "mono",
    "radius": "radius"
  };
  var v = (name, fallback) => `var(--${name}, var(--oc-${OC_ALIAS[name]}, ${fallback}))`;
  var bg = v("surface-background", "transparent");
  var elevated = v("surface-elevated", "transparent");
  var elevatedFg = v("surface-elevated-foreground", "inherit");
  var fg = v("surface-foreground", "inherit");
  var muted = v("surface-muted-foreground", "gray");
  var secondary = v("surface-muted", "transparent");
  var border = v("interactive-border", "currentColor");
  var hover = v("interactive-hover", "transparent");
  var active = v("interactive-active", "transparent");
  var selection = v("interactive-selection", "transparent");
  var selectionFg = v("interactive-selection-foreground", "inherit");
  var primary = v("primary", "currentColor");
  var primaryText = v("primary-text", "inherit");
  var errorText = v("error-text", "inherit");
  var font = v("font-sans", "inherit");
  var mono = v("font-mono", "monospace");
  var radius = v("radius", "9px");
  var controlRadius = `calc(${radius} - 2px)`;
  var smallRadius = `calc(${radius} - 4px)`;
  var mix = (color, pct, base = "transparent") => `color-mix(in srgb, ${color} ${pct}%, ${base})`;
  var focusFill = `background-image: linear-gradient(${hover}, ${hover});`;
  var field = (edge, width = "0.5px") => `box-shadow: inset 0 0 0 ${width} ${edge}, var(--oc-sdk-field-lift);`;
  var raised = "border-color: var(--oc-sdk-edge); box-shadow: var(--oc-sdk-raised-lift);";
  var litButton = "box-shadow: var(--oc-sdk-lit);";
  var darkLift = `inset 0 0.5px 0 0 ${mix(fg, 8)}, 0 1px 2px 0 rgb(0 0 0 / 0.4)`;
  var THEME_VARS = `
:root {
  --oc-sdk-edge: ${mix(fg, 16)};
  --oc-sdk-field-bg: ${elevated};
  --oc-sdk-raised-bg: ${bg};
  --oc-sdk-field-lift: inset 0 1px 2px 0 rgb(0 0 0 / 0.04);
  --oc-sdk-raised-lift: 0 1px 1.5px 0 rgb(0 0 0 / 0.08);
  --oc-sdk-lit: inset 0 1px 0 0 rgb(255 255 255 / 0.2), 0 1px 1.5px 0 rgb(0 0 0 / 0.1);
  --oc-sdk-float-edge: rgb(0 0 0 / 0.14);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.7), 0 1px 2px -0.5px rgb(0 0 0 / 0.06), 0 4px 8px -2px rgb(0 0 0 / 0.08), 0 12px 20px -4px rgb(0 0 0 / 0.06);
}
:root[data-oc-theme="dark"] {
  --oc-sdk-edge: ${mix(fg, 14)};
  --oc-sdk-field-bg: ${mix(bg, 50, elevated)};
  --oc-sdk-raised-bg: ${elevated};
  --oc-sdk-field-lift: ${darkLift};
  --oc-sdk-raised-lift: ${darkLift};
  --oc-sdk-lit: ${darkLift};
  --oc-sdk-float-edge: rgb(0 0 0 / 0.55);
  --oc-sdk-float: inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 0.5px rgb(255 255 255 / 0.08), 0 8px 16px 0 rgb(0 0 0 / 0.25), 0 4px 8px 0 rgb(0 0 0 / 0.25);
}`;
  var tone = (name) => {
    const color = v(`status-${name}`, "currentColor");
    return `
.oc-sdk[data-tone="${name}"], .oc-sdk [data-tone="${name}"] { --oc-sdk-tone: ${color}; --oc-sdk-tone-text: ${v(`${name}-text`, "inherit")}; }`;
  };
  var len = (px) => `calc(${px}rem / 14)`;
  var UI_SIZE_CSS = `
.oc-sdk { box-sizing: border-box; font-size: 0.875rem; line-height: 1.45; }
.oc-sdk *, .oc-sdk *::before, .oc-sdk *::after { box-sizing: border-box; }
/* :where() keeps the reset at zero specificity so every primitive class below overrides it. */
:where(.oc-sdk) :where(button, input, textarea), :where(button.oc-sdk, input.oc-sdk, textarea.oc-sdk) { font: inherit; color: inherit; margin: 0; }
:where(.oc-sdk) :where(button), :where(button.oc-sdk) { cursor: pointer; background: none; border: 0; padding: 0; }
.oc-sdk button:disabled, button.oc-sdk:disabled, .oc-sdk[aria-disabled="true"], .oc-sdk [aria-disabled="true"] { opacity: .5; pointer-events: none; }

.oc-sdk-btn { display: inline-flex; align-items: center; justify-content: center; gap: ${len(8)}; height: ${len(32)}; padding: 0 ${len(12)}; border: 1px solid transparent; font-size: 0.875rem; font-weight: 500; line-height: 1; white-space: nowrap; }
.oc-sdk-btn[data-size="sm"] { gap: ${len(6)}; height: ${len(28)}; padding: 0 ${len(10)}; font-size: 0.8125rem; }
.oc-sdk-btn[data-size="xs"] { gap: ${len(4)}; height: ${len(24)}; padding: 0 ${len(8)}; font-size: 0.75rem; }
.oc-sdk-btn[data-loading="true"] { opacity: .5; pointer-events: none; }
.oc-sdk-btn > .oc-sdk-spinner-ring { width: ${len(14)}; height: ${len(14)}; }

.oc-sdk-field { display: flex; flex-direction: column; gap: ${len(4)}; min-width: 0; }
.oc-sdk-field-label { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-field-note { font-size: 0.75rem; }
.oc-sdk-input { display: block; width: 100%; min-width: 0; height: ${len(32)}; padding: 0 ${len(10)}; border: 0; font-size: 0.875rem; line-height: 1.45; appearance: none; }
textarea.oc-sdk-input { height: auto; padding: ${len(8)} ${len(10)}; resize: vertical; }

.oc-sdk-search { position: relative; min-width: 0; }
.oc-sdk-search .oc-sdk-input { padding-left: ${len(34)}; padding-right: ${len(34)}; }
.oc-sdk-search-icon { position: absolute; left: ${len(11)}; top: 50%; transform: translateY(-50%); pointer-events: none; }
.oc-sdk-search-clear { position: absolute; right: ${len(6)}; top: 50%; transform: translateY(-50%); display: none; align-items: center; justify-content: center; width: ${len(24)}; height: ${len(24)}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-clear { display: inline-flex; }

.oc-sdk-select { position: relative; display: flex; flex-direction: column; gap: ${len(4)}; min-width: 0; }
.oc-sdk-trigger { display: inline-flex; align-items: center; gap: ${len(6)}; align-self: flex-start; width: auto; max-width: 100%; min-width: 0; height: ${len(28)}; padding: 0 ${len(10)}; border: 1px solid transparent; font-size: 0.8125rem; text-align: left; }
.oc-sdk-trigger-value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-trigger-chevron { flex: 0 0 auto; }
.oc-sdk-popup { position: fixed; z-index: 50; display: flex; flex-direction: column; gap: ${len(2)}; min-width: ${len(160)}; max-width: calc(100vw - ${len(16)}); max-height: min(${len(320)}, calc(100vh - ${len(16)})); overflow: auto; padding: ${len(4)}; border: 1px solid transparent; }
.oc-sdk-popup-search { flex: 0 0 auto; padding: ${len(2)} ${len(2)} ${len(4)}; }
.oc-sdk-popup-search .oc-sdk-input { height: ${len(28)}; font-size: 0.8125rem; }
.oc-sdk-option { display: flex; align-items: center; gap: ${len(8)}; width: 100%; padding: ${len(6)} ${len(8)}; font-size: 0.8125rem; text-align: left; }
.oc-sdk-option-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-option-hint { flex: 0 0 auto; font-size: 0.75rem; }
.oc-sdk-option-check { flex: 0 0 auto; display: inline-flex; width: ${len(14)}; visibility: hidden; }
.oc-sdk-option[aria-selected="true"] > .oc-sdk-option-check { visibility: visible; }
.oc-sdk-popup-empty { padding: ${len(8)}; font-size: 0.8125rem; }

.oc-sdk-check { display: inline-flex; align-items: flex-start; gap: ${len(8)}; width: 100%; text-align: left; }
.oc-sdk-check-box { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: ${len(14)}; height: ${len(14)}; margin-top: ${len(3)}; border: 1px solid transparent; }
.oc-sdk-check-box > svg { display: none; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box > svg { display: block; }
.oc-sdk-check-thumb { flex: 0 0 auto; position: relative; width: ${len(36)}; height: ${len(20)}; --oc-sdk-thumb-travel: ${len(16)}; }
.oc-sdk-check-thumb::after { content: ""; position: absolute; top: ${len(2)}; left: ${len(2)}; width: ${len(16)}; height: ${len(16)}; }
.oc-sdk-check-text { display: flex; flex-direction: column; min-width: 0; }
.oc-sdk-check-label { font-size: 0.875rem; }
.oc-sdk-check-desc { font-size: 0.75rem; }

.oc-sdk-tabs { display: inline-flex; gap: ${len(2)}; padding: ${len(2)}; max-width: 100%; overflow: auto; }
.oc-sdk-tab { display: inline-flex; align-items: center; gap: ${len(6)}; height: ${len(28)}; padding: 0 ${len(10)}; border: 1px solid transparent; font-size: 0.8125rem; font-weight: 500; white-space: nowrap; }
.oc-sdk-tab-count { font-size: 0.75rem; font-variant-numeric: tabular-nums; }

.oc-sdk-badge { display: inline-flex; align-items: center; padding: ${len(1)} ${len(6)}; font-size: ${len(11)}; font-weight: 500; line-height: ${len(16)}; white-space: nowrap; }

.oc-sdk-list { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.oc-sdk-row { display: flex; align-items: center; gap: ${len(8)}; width: 100%; padding: ${len(6)} ${len(8)}; text-align: left; }
.oc-sdk-row-lead { flex: 0 0 auto; width: ${len(64)}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
.oc-sdk-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.oc-sdk-row-sub { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.75rem; }
.oc-sdk-row-meta { flex: 0 0 auto; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-list-empty { padding: ${len(16)} ${len(8)}; text-align: center; font-size: 0.8125rem; }

.oc-sdk-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: ${len(4)}; padding: ${len(40)} ${len(16)}; text-align: center; }
.oc-sdk-empty-title { margin: 0; font-size: 0.8125rem; font-weight: 600; }
.oc-sdk-empty-body { margin: 0; max-width: 32rem; font-size: 0.8125rem; }
.oc-sdk-empty-action { margin-top: ${len(12)}; }

@keyframes oc-sdk-spin { to { transform: rotate(360deg); } }
.oc-sdk-spinner { display: inline-flex; align-items: center; gap: ${len(8)}; font-size: 0.8125rem; }
.oc-sdk-spinner-ring { width: ${len(16)}; height: ${len(16)}; border: 2px solid transparent; animation: oc-sdk-spin .8s linear infinite; }
.oc-sdk-spinner[data-size="sm"] .oc-sdk-spinner-ring { width: ${len(12)}; height: ${len(12)}; }

.oc-sdk-banner { display: flex; align-items: flex-start; gap: ${len(12)}; padding: ${len(8)} ${len(12)}; border: 1px solid transparent; }
.oc-sdk-banner-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: ${len(2)}; }
.oc-sdk-banner-title { font-size: 0.8125rem; font-weight: 500; }
.oc-sdk-banner-body { font-size: 0.8125rem; }
.oc-sdk-banner-action { flex: 0 0 auto; }

.oc-sdk-separator { display: flex; align-items: center; gap: ${len(8)}; width: 100%; margin: ${len(8)} 0; font-size: 0.75rem; }
.oc-sdk-separator::before, .oc-sdk-separator::after { content: ""; flex: 1 1 auto; height: 1px; }
.oc-sdk-separator[data-labeled="false"]::after { display: none; }
.oc-sdk-popup > .oc-sdk-separator { margin: ${len(4)} 0; }

.oc-sdk-progress { display: flex; flex-direction: column; gap: ${len(4)}; min-width: 0; }
.oc-sdk-progress-label { display: flex; justify-content: space-between; font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.oc-sdk-progress-track { height: ${len(6)}; overflow: hidden; }
.oc-sdk-progress-fill { height: 100%; transform-origin: left; transition: transform 200ms ease-out; }
.oc-sdk-progress-value { display: inline-flex; align-items: center; gap: ${len(2)}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { font-weight: 600; }

.oc-sdk-menu { position: relative; display: inline-flex; }

.oc-sdk-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.oc-sdk-text img { display: block; max-width: 100%; margin: ${len(8)} 0; }

/* Under a finger the controls reach the app's touch sizes: rows and options 44px like its sheets, every other
   control at least 36px. Inputs keep 16px text, below which iOS zooms the page on focus. */
@media (pointer: coarse) {
  .oc-sdk-btn, .oc-sdk-input { height: ${len(40)}; }
  .oc-sdk-btn[data-size="sm"], .oc-sdk-btn[data-size="xs"], .oc-sdk-trigger, .oc-sdk-tab, .oc-sdk-popup-search .oc-sdk-input { height: ${len(36)}; }
  .oc-sdk-input, .oc-sdk-popup-search .oc-sdk-input { font-size: max(16px, 0.875rem); }
  .oc-sdk-search-clear { width: ${len(36)}; height: ${len(36)}; right: 0; }
  .oc-sdk-row, .oc-sdk-option { min-height: ${len(44)}; }
  .oc-sdk-check { min-height: ${len(36)}; padding: ${len(8)} 0; }
}
`;
  var GUEST_UI_LOOK_CSS = `${THEME_VARS}
.oc-sdk { color: ${fg}; font-family: ${font}; }
.oc-sdk :focus-visible, .oc-sdk:focus-visible { outline: none; }
.oc-sdk :where(button, a[href], [role="button"], [role="tab"], [role="option"]):focus-visible, button.oc-sdk:focus-visible { ${focusFill} }
.oc-sdk-mono { font-family: ${mono}; }
.oc-sdk-muted { color: ${muted}; }
${tone("success")}${tone("warning")}${tone("error")}${tone("info")}
.oc-sdk[data-tone="primary"], .oc-sdk [data-tone="primary"] { --oc-sdk-tone: ${primary}; --oc-sdk-tone-text: ${primaryText}; }

.oc-sdk-btn { border-radius: ${controlRadius}; transition: background 150ms ease-out, color 150ms ease-out; }
.oc-sdk-btn[data-size="xs"] { border-radius: ${smallRadius}; }
.oc-sdk-btn[data-variant="default"] { color: ${primaryText}; background: ${mix(primary, 10, bg)}; border-color: ${mix(primary, 12)}; ${litButton} }
.oc-sdk-btn[data-variant="default"]:hover { background: ${mix(primary, 16, bg)}; }
.oc-sdk-btn[data-variant="default"]:active { background: ${mix(primary, 22, bg)}; box-shadow: none; }
.oc-sdk-btn[data-variant="secondary"] { background: ${secondary}; color: var(--oc-fg); }
.oc-sdk-btn[data-variant="secondary"]:hover { background-image: linear-gradient(${hover}, ${hover}); }
.oc-sdk-btn[data-variant="secondary"]:active { background-image: linear-gradient(${active}, ${active}); }
.oc-sdk-btn[data-variant="outline"] { background: var(--oc-sdk-raised-bg); color: ${elevatedFg}; ${raised} }
.oc-sdk-btn[data-variant="outline"]:hover { background-image: linear-gradient(${hover}, ${hover}); }
.oc-sdk-btn[data-variant="outline"]:active { background-image: linear-gradient(${active}, ${active}); box-shadow: none; }
.oc-sdk-btn[data-variant="ghost"] { background: transparent; }
.oc-sdk-btn[data-variant="ghost"]:hover { background: ${hover}; }
.oc-sdk-btn[data-variant="ghost"]:active { background: ${active}; }
.oc-sdk-btn[data-variant="destructive"] { --oc-sdk-tone: ${v("status-error", "red")}; color: ${errorText}; background: ${mix("var(--oc-sdk-tone)", 7, bg)}; border-color: ${mix("var(--oc-sdk-tone)", 12)}; ${litButton} }
.oc-sdk-btn[data-variant="destructive"]:hover { background: ${mix("var(--oc-sdk-tone)", 9, bg)}; }
.oc-sdk-btn[data-variant="destructive"]:active { background: ${mix("var(--oc-sdk-tone)", 11, bg)}; box-shadow: none; }

.oc-sdk-field-note { color: ${muted}; }
.oc-sdk-field[data-invalid="true"] .oc-sdk-field-note { color: ${errorText}; }
.oc-sdk-input { border-radius: ${controlRadius}; background: var(--oc-sdk-field-bg); color: ${elevatedFg}; ${field("var(--oc-sdk-edge)")} transition: background 150ms ease-out; }
.oc-sdk-input::placeholder { color: ${muted}; }
.oc-sdk-input:hover:not(:focus) { background-image: linear-gradient(${hover}, ${hover}); }
.oc-sdk-input:focus, .oc-sdk-input:focus-visible { ${field(mix(fg, 26), "1px")} }
.oc-sdk-field[data-invalid="true"] .oc-sdk-input, .oc-sdk-field[data-invalid="true"] .oc-sdk-input:focus { ${field(v("status-error", "red"), "1px")} }
.oc-sdk-input[data-mono="true"] { font-family: ${mono}; }

.oc-sdk-search-icon { color: ${muted}; }
.oc-sdk-search[data-active="true"] .oc-sdk-search-icon { color: ${primary}; }
.oc-sdk-search-clear { border-radius: ${smallRadius}; color: ${muted}; }
.oc-sdk-search-clear:hover { background: ${hover}; color: ${fg}; }

.oc-sdk-trigger { border-radius: ${controlRadius}; background: var(--oc-sdk-raised-bg); color: ${elevatedFg}; ${raised} transition: background 150ms ease-out; }
.oc-sdk-trigger:hover { background-image: linear-gradient(${hover}, ${hover}); }
.oc-sdk-trigger[aria-expanded="true"] { background-image: linear-gradient(${active}, ${active}); }
.oc-sdk-trigger-value[data-empty="true"] { color: ${muted}; }
.oc-sdk-trigger-chevron { color: ${muted}; }
/* The app's floating level: the glass edge (a hairline ring and a lit top line, dark outside and light inside in dark themes) over soft shadows. The outer ring is the border, over the page like the app's. */
.oc-sdk-popup { --surface-foreground: ${elevatedFg}; border-color: var(--oc-sdk-float-edge); border-radius: 12px; background: ${elevated}; background-clip: padding-box; color: ${elevatedFg}; box-shadow: var(--oc-sdk-float); }
.oc-sdk-option { border-radius: 8px; }
.oc-sdk-option[data-active="true"] { background: ${hover}; }
/* A selected option shows a check mark in the text colour, like the app's own pickers. Options without the mark come
   from bundles built before it existed and keep the selection fill as their only sign of the choice. */
.oc-sdk-option[aria-selected="true"]:not([data-mark]) { background: ${selection}; color: ${selectionFg}; }
.oc-sdk-option-check { color: ${fg}; }
.oc-sdk-option[data-destructive="true"] { color: ${errorText}; }
.oc-sdk-option[data-destructive="true"][data-active="true"] { background: ${mix(v("status-error", "red"), 10)}; }
.oc-sdk-option-hint { color: ${muted}; }
.oc-sdk-popup-empty { color: ${muted}; }

/* Checked stays neutral: the mark carries the state, and the primary colour stays with primary actions. */
.oc-sdk-check-box { border-color: ${border}; border-radius: 4px; color: ${fg}; transition: border-color 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-box { border-color: ${mix(fg, 60, border)}; }
.oc-sdk-check-thumb { border-radius: 9999px; background: ${border}; transition: background 150ms ease-out; }
.oc-sdk-check-thumb::after { border-radius: 9999px; background: ${bg}; transition: transform 150ms ease-out; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb { background: ${primary}; }
.oc-sdk-check[aria-checked="true"] .oc-sdk-check-thumb::after { transform: translateX(var(--oc-sdk-thumb-travel, 16px)); }
.oc-sdk-check:focus-visible { box-shadow: none; }
.oc-sdk-check:focus-visible .oc-sdk-check-box, .oc-sdk-check:focus-visible .oc-sdk-check-thumb { ${focusFill} }
.oc-sdk-check-desc { color: ${muted}; }

.oc-sdk-tabs { border-radius: 10px; }
.oc-sdk-tabs[data-track="true"] { background: ${mix(fg, 4)}; box-shadow: inset 0 1px 2px 0 rgb(0 0 0 / 0.16); }
.oc-sdk-tab { border-radius: 8px; color: ${muted}; transition: color 150ms ease-out, background 150ms ease-out; }
.oc-sdk-tab:hover { color: ${fg}; }
.oc-sdk-tab[aria-selected="true"] { color: ${selectionFg}; background: ${selection}; border-color: ${border}; }
.oc-sdk-tabs[data-track="true"] .oc-sdk-tab[aria-selected="true"] { color: ${elevatedFg}; background: var(--oc-sdk-raised-bg); ${raised} }
.oc-sdk-tab-count { color: ${muted}; }

/* The app's neutral badge: a step of the text colour, the same in every theme. */
.oc-sdk-badge { border-radius: 9999px; background: ${mix(fg, 6)}; color: ${muted}; }
.oc-sdk-badge[data-tone] { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); background: ${mix("var(--oc-sdk-tone)", 15)}; }

.oc-sdk-row { border-radius: 6px; transition: background 120ms ease-out; }
.oc-sdk-row:hover, .oc-sdk-row[data-active="true"] { background: ${hover}; }
.oc-sdk-row[aria-selected="true"] { background: ${selection}; color: ${selectionFg}; }
.oc-sdk-row-lead { font-family: ${mono}; color: ${muted}; }
.oc-sdk-row-sub { color: ${muted}; }
.oc-sdk-row-meta { color: ${muted}; }
.oc-sdk-row[aria-selected="true"] .oc-sdk-row-lead, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-sub, .oc-sdk-row[aria-selected="true"] .oc-sdk-row-meta { color: inherit; opacity: .75; }
.oc-sdk-list-empty { color: ${muted}; }

.oc-sdk-empty-body { color: ${muted}; }

.oc-sdk-spinner { color: ${muted}; }
.oc-sdk-spinner-ring { border-color: ${border}; border-top-color: ${primary}; border-radius: 9999px; }

/* Set apart by its tint alone, like the app's banners. */
.oc-sdk-banner { border-color: transparent; border-radius: 8px; background: ${mix("var(--oc-sdk-tone)", 10)}; }
.oc-sdk-banner-title { color: var(--oc-sdk-tone-text, var(--oc-sdk-tone)); }
.oc-sdk-banner-body { color: ${muted}; }

.oc-sdk-separator { color: ${muted}; }
.oc-sdk-separator::before, .oc-sdk-separator::after { background: ${mix(border, 40)}; }

.oc-sdk-progress-label { color: ${muted}; }
/* The app's progress: a groove a step of the text colour, green once done. Older bundles mark done only through aria-valuenow. */
.oc-sdk-progress-track { border-radius: 9999px; background: ${mix(fg, 6)}; }
.oc-sdk-progress-fill { border-radius: 9999px; background: var(--oc-sdk-tone, ${primary}); }
.oc-sdk-progress-track[aria-valuenow="100"] > .oc-sdk-progress-fill:not([data-tone]) { background: ${v("status-success", "currentColor")}; }
.oc-sdk-progress[data-done="true"] .oc-sdk-progress-value { color: ${v("success-text", "inherit")}; }

.oc-sdk-text a { color: ${primaryText}; text-decoration: underline; text-underline-offset: 2px; }
.oc-sdk-text img { border-radius: 8px; border: 1px solid ${mix(border, 60)}; }
`;
  var UI_CSS = `
${GUEST_SCROLLBAR_CSS}
${UI_SIZE_CSS}
${GUEST_UI_LOOK_CSS}`;

  // src/i18n.ts
  var LOCALES = ["en", "es"];
  var match = (tag) => {
    const base = tag?.trim().toLowerCase().split(/[-_]/)[0];
    return LOCALES.find((one) => one === base) ?? null;
  };
  var pickLocale = (tag) => match(tag) ?? "en";
  var detectLocale = (hostLocale) => {
    if (hostLocale) return pickLocale(hostLocale);
    const browser = globalThis;
    return (browser.navigator?.languages ?? []).map(match).find((one) => one !== null) ?? "en";
  };
  var current = "en";
  var track = () => {
  };
  var listeners = /* @__PURE__ */ new Set();
  var getLocale = () => {
    track();
    return current;
  };
  var setLocale = (locale) => {
    if (locale === current) return;
    current = locale;
    for (const listener of listeners) listener(locale);
  };
  var onLocaleChange = (listener) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  var made = /* @__PURE__ */ new Map();
  var cached = (kind, locale, options, make) => {
    const key = `${kind} ${locale} ${JSON.stringify(options)}`;
    if (!made.has(key)) made.set(key, make());
    return made.get(key);
  };
  var formatNumber = (value, { locale = getLocale(), ...options } = {}) => cached("n", locale, options, () => new Intl.NumberFormat(locale, options)).format(value);
  var UNITS = [
    ["second", 60],
    ["minute", 60],
    ["hour", 24],
    ["day", 7],
    ["week", 4.35],
    ["month", 12],
    ["year", Number.POSITIVE_INFINITY]
  ];
  var PLURAL = /\{(\w+), plural,((?:\s*=?\w+\s*\{(?:[^{}]|\{\w+\})*\})+)\s*\}/g;
  var FORM = /(=?\w+)\s*\{((?:[^{}]|\{\w+\})*)\}/g;
  var interpolate = (template, params = {}, locale = getLocale()) => template.replaceAll(PLURAL, (_, name, forms) => {
    const count = Number(params[name]);
    const rules = cached("p", locale, {}, () => new Intl.PluralRules(locale));
    const found = new Map([...forms.matchAll(FORM)].map(([, which, text]) => [which, text]));
    const form = found.get(`=${count}`) ?? found.get(rules.select(count)) ?? found.get("other");
    return (form ?? "").replaceAll("#", `{${name}}`);
  }).replaceAll(/\{(\w+)\}/g, (whole, name) => {
    const value = params[name];
    if (value === void 0) return whole;
    return typeof value === "number" ? formatNumber(value, { locale }) : value;
  });
  var createTranslate = (dictionaries) => (key, params, locale = getLocale()) => interpolate(dictionaries[locale][key], params, locale);

  // src/locale.js
  var followHostLocale = (host2, redraw) => {
    setLocale(detectLocale());
    document.documentElement.lang = getLocale();
    onLocaleChange((next) => {
      document.documentElement.lang = next;
      redraw();
    });
    return host2.onReady((context) => setLocale(detectLocale(context.locale)));
  };
  var withLocale = (request2) => ({ ...request2, query: { ...request2.query, locale: getLocale() } });

  // src/messages.en.ts
  var en = {
    "common.cancel": "Cancel",
    "common.yes": "Yes",
    "common.no": "No",
    "nav.back": "Back",
    "nav.forward": "Forward",
    "nav.reload": "Reload",
    "nav.stop": "Stop loading",
    "dock.session": "Browser session",
    "dock.typingField": "Text to type into the page",
    "dock.address": "Address",
    "dock.pages": "Pages",
    "dock.newTab": "New tab",
    "dock.closeTab": "Close {page}",
    "dock.openForChat": "Open for this chat",
    "dock.openForChatTitle": "Open a browser for {chat}",
    "dock.project": "project",
    "dock.selectMenusOn": "Disable visible native select menus",
    "dock.selectMenusOff": "Show native select menus in the shared browser",
    "dock.devtoolsOpen": "Close Chrome DevTools and show the page",
    "dock.devtoolsClosed": "Open Chrome DevTools for this page",
    "dock.keyboardHide": "Hide the keyboard",
    "dock.keyboardType": "Type into the page with the keyboard",
    "dock.keyboardTakeControl": "Tap a field in the page to take control, then type into it",
    "dock.problems": "{errors, plural, one {# error} other {# errors}} and {warnings, plural, one {# warning} other {# warnings}} on this page.",
    "dock.problemsHide": "Hide the list.",
    "dock.problemsShow": "Show them under the address bar.",
    "dock.serviceStatus": "Service returned {status}",
    "dock.commandFailed": "Browser command failed",
    "dock.serviceUnavailable": "Browser service unavailable",
    "dock.typingFailed": "Typing failed",
    "dock.copyTooLong": "This text is too long to copy from the shared browser.",
    "dock.copySelectFirst": "Select text on the page to copy it.",
    "dock.copyReady": "The copied text is ready.",
    "viewport.group": "Viewport",
    "viewport.size": "Viewport size",
    "viewport.fit": "Fit panel",
    "viewport.mobile": "Mobile",
    "viewport.tablet": "Tablet",
    "viewport.desktop": "Desktop",
    "viewport.preset": "{name} {width} \xD7 {height}",
    "viewport.custom": "Custom size\u2026",
    "viewport.current": "Custom {width} \xD7 {height}",
    "viewport.rotate": "Rotate the viewport",
    "viewport.emulateMobile": "Emulate a mobile device",
    "viewport.width": "Viewport width",
    "viewport.height": "Viewport height",
    "viewport.pixels": "A whole number of pixels up to {max}",
    "viewport.apply": "Apply this size",
    "viewport.agentChose": "The agent chose this viewport. Pick another size to take it over.",
    "console.label": "Page errors and warnings",
    "console.header": "Errors and warnings since this page loaded. Browser inspector, under Extension pages, has the full console and network.",
    "console.list": "Errors and warnings since this page loaded",
    "console.error": "Error",
    "console.warning": "Warning",
    "console.empty": "No errors or warnings since this page loaded.",
    "dialog.label": "The page asks",
    "dialog.answer": "Answer",
    "dialog.ok": "OK",
    "dialog.confirm": "The page asks you to confirm",
    "status.ready": "Click or type in the page to take control. Enter an address and press Enter to navigate.",
    "status.waitingForChat": "Open this chat's browser or ask the agent to use openchamber_web",
    "status.waiting": "Ask the agent to open a page with openchamber_web",
    "status.waitingTitle": "The browser starts with the agent's first browser action in a chat, or when you open it for the chat you are viewing.",
    "status.youControl": "You have control of the page, so this toolbar acts on it too.",
    "status.otherControls": "Another viewer has control of the page. The toolbar works again once they hand it back.",
    "status.agent": "Waiting for the agent action to finish",
    "inspector.title": "Browser inspector",
    "inspector.starting": "Starting capture",
    "inspector.hint": "Capture starts when you open the inspector. Closing it clears captured data.",
    "inspector.emptyTitle": "Open a page in Server Browser to inspect it",
    "inspector.emptyBody": "The inspector follows the tab visible in Server Browser and checks again every two seconds.",
    "inspector.console": "Console",
    "inspector.consoleMessages": "Console messages",
    "inspector.runPlaceholder": "Run JavaScript in the page",
    "inspector.runLabel": "JavaScript to run in the page",
    "inspector.runHint": "Ctrl/Cmd+Enter to run. Enter adds a new line.",
    "inspector.network": "Network",
    "inspector.requests": "Captured requests",
    "inspector.details": "Request details",
    "inspector.method": "Method",
    "inspector.status": "Status",
    "inspector.url": "URL",
    "inspector.type": "Type",
    "inspector.size": "Size",
    "inspector.time": "Time",
    "inspector.filter": "Filter messages or requests",
    "inspector.filterLabel": "Filter inspector entries",
    "inspector.omitted": "Entries omitted: {n}",
    "inspector.debug": "Debug",
    "inspector.info": "Info",
    "inspector.log": "Log",
    "inspector.warning": "Warning",
    "inspector.error": "Error",
    "inspector.command": "Command",
    "inspector.result": "Result",
    "inspector.errorResult": "Error result",
    "inspector.truncated": "Truncated",
    "inspector.pending": "Pending",
    "inspector.failed": "Failed",
    "inspector.complete": "Complete",
    "inspector.cached": "{type} (cache)",
    "inspector.milliseconds": "{ms} ms",
    "inspector.closeDetails": "Close request details",
    "inspector.general": "General",
    "inspector.contentType": "Content type",
    "inspector.state": "State",
    "inspector.duration": "Duration",
    "inspector.transferred": "Transferred",
    "inspector.fromCache": "From cache",
    "inspector.failure": "Failure",
    "inspector.unavailable": "Unavailable",
    "inspector.noHeaders": "No headers available.",
    "inspector.requestHeaders": "Request headers",
    "inspector.responseHeaders": "Response headers",
    "inspector.bodies": "Bodies",
    "inspector.loadBodies": "Load bodies",
    "inspector.requestBody": "Request body",
    "inspector.responseBody": "Response body",
    "inspector.noBody": "No body available.",
    "inspector.previewTruncated": "Preview truncated.",
    "inspector.bodyNotRequested": "Bodies are loaded only when you request them.",
    "inspector.bodyUnavailable": "Bodies are no longer available for this request.",
    "inspector.bodyUnsupported": "Body preview is not supported for this response.",
    "inspector.noPage": "No browser page is visible",
    "inspector.captureFailed": "Could not start capture",
    "inspector.tryAgain": "Try again",
    "inspector.visibleTab": "the visible tab",
    "inspector.capturing": "Capturing {tab}",
    "inspector.capturingNewTab": "Capturing a new tab",
    "inspector.clear": "Clear",
    "inspector.previous": "Previous command",
    "inspector.next": "Next command",
    "inspector.run": "Run",
    "inspector.running": "Running",
    "inspector.tooLong": "Enter JavaScript with at most {max} characters.",
    "inspector.notCapturing": "The inspector is not capturing a page yet.",
    "inspector.evaluationTimeout": "JavaScript timed out. The page may still be running it.",
    "inspector.evaluationFailed": "Could not run the JavaScript. Try again.",
    "inspector.busy": "Another command is still running, or the JavaScript is too long.",
    "inspector.requestGone": "This request is no longer available.",
    "inspector.requestFailed": "Could not load request details. Try again.",
    "inspector.serviceStatus": "The browser service answered {status}",
    "inspectorError.unavailable": "The inspector needs an open browser tab",
    "inspectorError.invalidRequest": "The inspector request is invalid or another request is still running",
    "inspectorError.captureGone": "This inspector capture is no longer available",
    "inspectorError.evaluationFailed": "Could not run JavaScript in this page",
    "inspectorError.evaluationTimeout": "JavaScript evaluation exceeded the time limit",
    "inspectorError.requestGone": "This captured request is no longer available",
    "inspectorError.requestFailed": "Could not read the captured request",
    "inspectorError.captureFailed": "Could not start the browser inspector",
    "inspectorError.agentActive": "The agent is using the browser; run JavaScript once its action finishes",
    "section.memory": "Memory of the server's Chrome for {n, plural, one {one browser} other {# browsers}}, across all projects",
    "section.agentWorking": "Agent working",
    "section.youControl": "You have control",
    "section.idle": "Idle",
    "section.tabs": "{n, plural, one {# tab} other {# tabs}}",
    "section.chat": "chat {id}",
    "section.close": "Close",
    "section.closeConfirm": "Close it?",
    "section.noneInProject": "No browser in this project. The agent opens one with openchamber_web.",
    "section.noneYet": "No browser yet. The agent opens one with openchamber_web.",
    "menu.copy": "Copy",
    "menu.paste": "Paste",
    "notice.chromeStopped": "Chrome stopped unexpectedly. The next browser action in this chat starts a new browser.",
    "error.dockLocked": "Dock controls are available only while the shared surface is idle or to the viewer in control",
    "error.viewChanged": "The browser view changed before the dock command ran",
    "error.dialogOpen": "The page is waiting for an answer to its dialog; answer it in the panel first",
    "error.noScope": "No browser scope is available yet",
    "error.scopeGone": "The selected browser scope no longer exists",
    "error.scopeLimit": "The browser scope limit ({max}) is in use by chats active in the last minute; try again shortly",
    "error.alreadyClosed": "This browser is already closed",
    "error.tapToType": "Tap the page to take control, then type",
    "error.tabGone": "That tab is no longer open",
    "error.absoluteUrl": "Open an absolute http(s) URL",
    "error.navigationFailed": "Navigation failed: {reason}",
    "error.nothingBack": "There is nothing to go back to",
    "error.nothingForward": "There is nothing to go forward to",
    "error.noDialog": "The page has no dialog open",
    "error.chromeStopped": "Chrome for this chat stopped unexpectedly; retry the action to start a new browser",
    "error.chromeSandbox": 'Chrome could not start its sandbox. If the service runs in a container or as root, set "noSandbox": true in config.json and restart the extension',
    "error.cancelled": "Browser action was cancelled",
    "error.timeout": "The page did not respond in time",
    "error.unknown": "Unknown browser state"
  };

  // src/messages.es.ts
  var es = {
    "common.cancel": "Cancelar",
    "common.yes": "S\xED",
    "common.no": "No",
    "nav.back": "Atr\xE1s",
    "nav.forward": "Adelante",
    "nav.reload": "Recargar",
    "nav.stop": "Detener la carga",
    "dock.session": "Sesi\xF3n del navegador",
    "dock.typingField": "Texto para escribir en la p\xE1gina",
    "dock.address": "Direcci\xF3n",
    "dock.pages": "P\xE1ginas",
    "dock.newTab": "Pesta\xF1a nueva",
    "dock.closeTab": "Cerrar {page}",
    "dock.openForChat": "Abrir para este chat",
    "dock.openForChatTitle": "Abrir un navegador para {chat}",
    "dock.project": "proyecto",
    "dock.selectMenusOn": "Desactivar los men\xFAs de selecci\xF3n nativos visibles",
    "dock.selectMenusOff": "Mostrar los men\xFAs de selecci\xF3n nativos en el navegador compartido",
    "dock.devtoolsOpen": "Cerrar las DevTools de Chrome y mostrar la p\xE1gina",
    "dock.devtoolsClosed": "Abrir las DevTools de Chrome para esta p\xE1gina",
    "dock.keyboardHide": "Ocultar el teclado",
    "dock.keyboardType": "Escribir en la p\xE1gina con el teclado",
    "dock.keyboardTakeControl": "Toca un campo de la p\xE1gina para tomar el control y luego escribe en \xE9l",
    "dock.problems": "{errors, plural, one {# error} other {# errores}} y {warnings, plural, one {# aviso} other {# avisos}} en esta p\xE1gina.",
    "dock.problemsHide": "Ocultar la lista.",
    "dock.problemsShow": "Mostrarlos bajo la barra de direcciones.",
    "dock.serviceStatus": "El servicio respondi\xF3 {status}",
    "dock.commandFailed": "Fall\xF3 la orden al navegador",
    "dock.serviceUnavailable": "El servicio del navegador no est\xE1 disponible",
    "dock.typingFailed": "No se pudo escribir",
    "dock.copyTooLong": "Este texto es demasiado largo para copiarlo desde el navegador compartido.",
    "dock.copySelectFirst": "Selecciona texto en la p\xE1gina para copiarlo.",
    "dock.copyReady": "El texto copiado est\xE1 listo.",
    "viewport.group": "Ventana",
    "viewport.size": "Tama\xF1o de la ventana",
    "viewport.fit": "Ajustar al panel",
    "viewport.mobile": "M\xF3vil",
    "viewport.tablet": "Tableta",
    "viewport.desktop": "Escritorio",
    "viewport.preset": "{name} {width} \xD7 {height}",
    "viewport.custom": "Otro tama\xF1o\u2026",
    "viewport.current": "Otro: {width} \xD7 {height}",
    "viewport.rotate": "Girar la ventana",
    "viewport.emulateMobile": "Emular un dispositivo m\xF3vil",
    "viewport.width": "Ancho de la ventana",
    "viewport.height": "Alto de la ventana",
    "viewport.pixels": "Un n\xFAmero entero de p\xEDxeles hasta {max}",
    "viewport.apply": "Aplicar este tama\xF1o",
    "viewport.agentChose": "El agente eligi\xF3 este tama\xF1o. Elige otro para tomarlo t\xFA.",
    "console.label": "Errores y avisos de la p\xE1gina",
    "console.header": "Errores y avisos desde que carg\xF3 esta p\xE1gina. Browser inspector, en P\xE1ginas de extensiones, tiene la consola y la red completas.",
    "console.list": "Errores y avisos desde que carg\xF3 esta p\xE1gina",
    "console.error": "Error",
    "console.warning": "Aviso",
    "console.empty": "Ning\xFAn error ni aviso desde que carg\xF3 esta p\xE1gina.",
    "dialog.label": "La p\xE1gina pregunta",
    "dialog.answer": "Respuesta",
    "dialog.ok": "Aceptar",
    "dialog.confirm": "La p\xE1gina te pide confirmar",
    "status.ready": "Haz clic o escribe en la p\xE1gina para tomar el control. Escribe una direcci\xF3n y pulsa Intro para ir a ella.",
    "status.waitingForChat": "Abre el navegador de este chat o pide al agente que use openchamber_web",
    "status.waiting": "Pide al agente que abra una p\xE1gina con openchamber_web",
    "status.waitingTitle": "El navegador arranca con la primera acci\xF3n del agente en un chat, o cuando lo abres para el chat que est\xE1s viendo.",
    "status.youControl": "Tienes el control de la p\xE1gina, as\xED que esta barra tambi\xE9n act\xFAa sobre ella.",
    "status.otherControls": "Otra persona tiene el control de la p\xE1gina. La barra vuelve a funcionar cuando lo devuelva.",
    "status.agent": "Esperando a que termine la acci\xF3n del agente",
    "inspector.title": "Inspector del navegador",
    "inspector.starting": "Iniciando la captura",
    "inspector.hint": "La captura empieza al abrir el inspector. Al cerrarlo se borra lo capturado.",
    "inspector.emptyTitle": "Abre una p\xE1gina en Server Browser para inspeccionarla",
    "inspector.emptyBody": "El inspector sigue la pesta\xF1a visible en Server Browser y vuelve a revisar cada dos segundos.",
    "inspector.console": "Consola",
    "inspector.consoleMessages": "Mensajes de la consola",
    "inspector.runPlaceholder": "Ejecuta JavaScript en la p\xE1gina",
    "inspector.runLabel": "JavaScript para ejecutar en la p\xE1gina",
    "inspector.runHint": "Ctrl/Cmd+Intro para ejecutar. Intro a\xF1ade una l\xEDnea.",
    "inspector.network": "Red",
    "inspector.requests": "Solicitudes capturadas",
    "inspector.details": "Detalles de la solicitud",
    "inspector.method": "M\xE9todo",
    "inspector.status": "Estado",
    "inspector.url": "URL",
    "inspector.type": "Tipo",
    "inspector.size": "Tama\xF1o",
    "inspector.time": "Tiempo",
    "inspector.filter": "Filtrar mensajes o solicitudes",
    "inspector.filterLabel": "Filtrar las entradas del inspector",
    "inspector.omitted": "Entradas omitidas: {n}",
    "inspector.debug": "Depuraci\xF3n",
    "inspector.info": "Info",
    "inspector.log": "Log",
    "inspector.warning": "Aviso",
    "inspector.error": "Error",
    "inspector.command": "Orden",
    "inspector.result": "Resultado",
    "inspector.errorResult": "Resultado con error",
    "inspector.truncated": "Recortado",
    "inspector.pending": "Pendiente",
    "inspector.failed": "Fallida",
    "inspector.complete": "Completa",
    "inspector.cached": "{type} (cach\xE9)",
    "inspector.milliseconds": "{ms} ms",
    "inspector.closeDetails": "Cerrar los detalles de la solicitud",
    "inspector.general": "General",
    "inspector.contentType": "Tipo de contenido",
    "inspector.state": "Situaci\xF3n",
    "inspector.duration": "Duraci\xF3n",
    "inspector.transferred": "Transferido",
    "inspector.fromCache": "De la cach\xE9",
    "inspector.failure": "Fallo",
    "inspector.unavailable": "No disponible",
    "inspector.noHeaders": "No hay encabezados.",
    "inspector.requestHeaders": "Encabezados de la solicitud",
    "inspector.responseHeaders": "Encabezados de la respuesta",
    "inspector.bodies": "Cuerpos",
    "inspector.loadBodies": "Cargar los cuerpos",
    "inspector.requestBody": "Cuerpo de la solicitud",
    "inspector.responseBody": "Cuerpo de la respuesta",
    "inspector.noBody": "No hay cuerpo.",
    "inspector.previewTruncated": "Vista previa recortada.",
    "inspector.bodyNotRequested": "Los cuerpos se cargan solo cuando los pides.",
    "inspector.bodyUnavailable": "Los cuerpos de esta solicitud ya no est\xE1n disponibles.",
    "inspector.bodyUnsupported": "No se puede previsualizar el cuerpo de esta respuesta.",
    "inspector.noPage": "No hay ninguna p\xE1gina del navegador visible",
    "inspector.captureFailed": "No se pudo iniciar la captura",
    "inspector.tryAgain": "Reintentar",
    "inspector.visibleTab": "la pesta\xF1a visible",
    "inspector.capturing": "Capturando {tab}",
    "inspector.capturingNewTab": "Capturando una pesta\xF1a nueva",
    "inspector.clear": "Limpiar",
    "inspector.previous": "Orden anterior",
    "inspector.next": "Orden siguiente",
    "inspector.run": "Ejecutar",
    "inspector.running": "Ejecutando",
    "inspector.tooLong": "Escribe JavaScript de {max} caracteres como m\xE1ximo.",
    "inspector.notCapturing": "El inspector todav\xEDa no est\xE1 capturando una p\xE1gina.",
    "inspector.evaluationTimeout": "El JavaScript super\xF3 el tiempo. Puede que la p\xE1gina a\xFAn lo est\xE9 ejecutando.",
    "inspector.evaluationFailed": "No se pudo ejecutar el JavaScript. Int\xE9ntalo de nuevo.",
    "inspector.busy": "Otra orden sigue en curso, o el JavaScript es demasiado largo.",
    "inspector.requestGone": "Esta solicitud ya no est\xE1 disponible.",
    "inspector.requestFailed": "No se pudieron cargar los detalles de la solicitud. Int\xE9ntalo de nuevo.",
    "inspector.serviceStatus": "El servicio del navegador respondi\xF3 {status}",
    "inspectorError.unavailable": "El inspector necesita una pesta\xF1a abierta del navegador",
    "inspectorError.invalidRequest": "La solicitud al inspector no es v\xE1lida u otra solicitud sigue en curso",
    "inspectorError.captureGone": "Esta captura del inspector ya no est\xE1 disponible",
    "inspectorError.evaluationFailed": "No se pudo ejecutar JavaScript en esta p\xE1gina",
    "inspectorError.evaluationTimeout": "La evaluaci\xF3n de JavaScript super\xF3 el tiempo l\xEDmite",
    "inspectorError.requestGone": "Esta solicitud capturada ya no est\xE1 disponible",
    "inspectorError.requestFailed": "No se pudo leer la solicitud capturada",
    "inspectorError.captureFailed": "No se pudo iniciar el inspector del navegador",
    "inspectorError.agentActive": "El agente est\xE1 usando el navegador; ejecuta JavaScript cuando termine su acci\xF3n",
    "section.memory": "Memoria del Chrome del servidor para {n, plural, one {un navegador} other {# navegadores}}, en todos los proyectos",
    "section.agentWorking": "El agente trabaja",
    "section.youControl": "Tienes el control",
    "section.idle": "Inactivo",
    "section.tabs": "{n, plural, one {# pesta\xF1a} other {# pesta\xF1as}}",
    "section.chat": "chat {id}",
    "section.close": "Cerrar",
    "section.closeConfirm": "\xBFCerrarlo?",
    "section.noneInProject": "Ning\xFAn navegador en este proyecto. El agente abre uno con openchamber_web.",
    "section.noneYet": "Todav\xEDa no hay navegador. El agente abre uno con openchamber_web.",
    "menu.copy": "Copiar",
    "menu.paste": "Pegar",
    "notice.chromeStopped": "Chrome se detuvo inesperadamente. La pr\xF3xima acci\xF3n del navegador en este chat abre uno nuevo.",
    "error.dockLocked": "Los controles de la barra solo funcionan mientras nadie usa la superficie compartida, o para quien tiene el control",
    "error.viewChanged": "La vista del navegador cambi\xF3 antes de que se ejecutara la orden",
    "error.dialogOpen": "La p\xE1gina espera una respuesta a su di\xE1logo; resp\xF3ndelo primero en el panel",
    "error.noScope": "Todav\xEDa no hay ning\xFAn navegador disponible",
    "error.scopeGone": "El navegador elegido ya no existe",
    "error.scopeLimit": "El l\xEDmite de navegadores ({max}) est\xE1 ocupado por chats activos en el \xFAltimo minuto; int\xE9ntalo de nuevo en un momento",
    "error.alreadyClosed": "Este navegador ya est\xE1 cerrado",
    "error.tapToType": "Toca la p\xE1gina para tomar el control y luego escribe",
    "error.tabGone": "Esa pesta\xF1a ya no est\xE1 abierta",
    "error.absoluteUrl": "Abre una URL http(s) absoluta",
    "error.navigationFailed": "Fall\xF3 la navegaci\xF3n: {reason}",
    "error.nothingBack": "No hay nada a lo que volver",
    "error.nothingForward": "No hay nada a lo que avanzar",
    "error.noDialog": "La p\xE1gina no tiene ning\xFAn di\xE1logo abierto",
    "error.chromeStopped": "El Chrome de este chat se detuvo inesperadamente; repite la acci\xF3n para abrir un navegador nuevo",
    "error.chromeSandbox": 'Chrome no pudo iniciar su sandbox. Si el servicio corre en un contenedor o como root, pon "noSandbox": true en config.json y reinicia la extensi\xF3n',
    "error.cancelled": "Se cancel\xF3 la acci\xF3n del navegador",
    "error.timeout": "La p\xE1gina no respondi\xF3 a tiempo",
    "error.unknown": "Estado del navegador desconocido"
  };

  // src/messages.ts
  var t = createTranslate({ en, es });

  // src/panel.js
  var host = connectHost();
  var root = document.querySelector("#root");
  if (!root) throw new Error("Missing panel root");
  var relabels = [];
  var translated = (apply) => {
    relabels.push(apply);
    apply();
  };
  var titled = (node, key) => translated(() => {
    node.title = t(key);
    node.setAttribute("aria-label", node.title);
  });
  followHostLocale(host, () => {
    for (const apply of relabels) apply();
    render();
  });
  var pixels = (value) => formatNumber(value, { useGrouping: false });
  var scopeSelect = document.createElement("select");
  scopeSelect.className = "scope-select";
  translated(() => scopeSelect.setAttribute("aria-label", t("dock.session")));
  var status = document.createElement("span");
  status.className = "status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  var setIcon = (button2, draw) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    draw(svg);
    button2.append(svg);
  };
  var addLine = (svg, attributes) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    for (const [name, value] of Object.entries(attributes)) line.setAttribute(name, value);
    svg.append(line);
  };
  var addPath = (svg, d) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.append(path);
  };
  var back = document.createElement("button");
  back.type = "button";
  back.className = "toolbar-button";
  titled(back, "nav.back");
  setIcon(back, (svg) => {
    addPath(svg, "m15 18-6-6 6-6");
    addLine(svg, { x1: "9", y1: "12", x2: "20", y2: "12" });
  });
  var forward = document.createElement("button");
  forward.type = "button";
  forward.className = "toolbar-button";
  titled(forward, "nav.forward");
  setIcon(forward, (svg) => {
    addPath(svg, "m9 18 6-6-6-6");
    addLine(svg, { x1: "4", y1: "12", x2: "15", y2: "12" });
  });
  var reload = document.createElement("button");
  reload.type = "button";
  reload.className = "toolbar-button";
  var reloadShowsStop = null;
  var drawReload = (loading) => {
    reload.title = t(loading ? "nav.stop" : "nav.reload");
    reload.setAttribute("aria-label", reload.title);
    if (reloadShowsStop === loading) return;
    reloadShowsStop = loading;
    reload.replaceChildren();
    setIcon(reload, loading ? (svg) => {
      addLine(svg, { x1: "6", y1: "6", x2: "18", y2: "18" });
      addLine(svg, { x1: "18", y1: "6", x2: "6", y2: "18" });
    } : (svg) => {
      addPath(svg, "M20 11a8 8 0 1 0-2.34 5.66");
      addPath(svg, "M20 4v7h-7");
    });
  };
  drawReload(false);
  var selectCompatibility = document.createElement("button");
  selectCompatibility.type = "button";
  selectCompatibility.className = "toolbar-button select-compatibility";
  selectCompatibility.setAttribute("aria-pressed", "false");
  setIcon(selectCompatibility, (svg) => {
    addPath(svg, "m7 15 5 5 5-5");
    addPath(svg, "m7 9 5-5 5 5");
  });
  var devtoolsToggle = document.createElement("button");
  devtoolsToggle.type = "button";
  devtoolsToggle.className = "toolbar-button devtools-toggle";
  devtoolsToggle.setAttribute("aria-pressed", "false");
  setIcon(devtoolsToggle, (svg) => {
    addPath(svg, "m8 7-5 5 5 5");
    addPath(svg, "m16 7 5 5-5 5");
    addLine(svg, { x1: "14", y1: "4", x2: "10", y2: "20" });
  });
  var keyboardToggle = document.createElement("button");
  keyboardToggle.type = "button";
  keyboardToggle.className = "toolbar-button keyboard-toggle";
  keyboardToggle.setAttribute("aria-pressed", "false");
  setIcon(keyboardToggle, (svg) => {
    addPath(svg, "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z");
    addPath(svg, "M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8");
  });
  var typingField = document.createElement("textarea");
  typingField.className = "typing-field";
  typingField.autocomplete = "off";
  typingField.autocapitalize = "off";
  typingField.spellcheck = false;
  translated(() => typingField.setAttribute("aria-label", t("dock.typingField")));
  var address = document.createElement("input");
  address.type = "text";
  address.inputMode = "url";
  address.enterKeyHint = "go";
  address.autocapitalize = "off";
  address.placeholder = "https://example.com";
  address.autocomplete = "off";
  address.spellcheck = false;
  translated(() => address.setAttribute("aria-label", t("dock.address")));
  var omnibox = document.createElement("div");
  omnibox.className = "omnibox";
  var VIEWPORT_PRESETS = Object.freeze({
    mobile: Object.freeze({ label: "viewport.mobile", width: 390, height: 844, mobile: true }),
    tablet: Object.freeze({ label: "viewport.tablet", width: 768, height: 1024, mobile: false }),
    desktop: Object.freeze({ label: "viewport.desktop", width: 1440, height: 900, mobile: false })
  });
  var viewportSelect = document.createElement("select");
  viewportSelect.className = "viewport-select";
  var fitOption = new Option("", "auto");
  var presetOptions = Object.keys(VIEWPORT_PRESETS).map((id) => new Option("", id));
  var customOption = new Option("", "custom");
  var currentCustomOption = new Option("", "current");
  currentCustomOption.hidden = true;
  currentCustomOption.disabled = true;
  viewportSelect.append(fitOption, ...presetOptions, currentCustomOption, customOption);
  translated(() => {
    viewportSelect.setAttribute("aria-label", t("viewport.size"));
    fitOption.text = t("viewport.fit");
    for (const option of presetOptions) {
      const preset = VIEWPORT_PRESETS[option.value];
      option.text = t("viewport.preset", { name: t(preset.label), width: pixels(preset.width), height: pixels(preset.height) });
    }
    customOption.text = t("viewport.custom");
  });
  var rotate = document.createElement("button");
  rotate.type = "button";
  rotate.className = "toolbar-button";
  titled(rotate, "viewport.rotate");
  setIcon(rotate, (svg) => {
    addPath(svg, "M4 12a8 8 0 0 1 13.66-5.66L20 8.5");
    addPath(svg, "M20 3.5v5h-5");
    addPath(svg, "M20 12a8 8 0 0 1-13.66 5.66L4 15.5");
    addPath(svg, "M4 20.5v-5h5");
  });
  var mobileToggle = document.createElement("button");
  mobileToggle.type = "button";
  mobileToggle.className = "toolbar-button mobile-toggle";
  titled(mobileToggle, "viewport.emulateMobile");
  mobileToggle.setAttribute("aria-pressed", "false");
  setIcon(mobileToggle, (svg) => {
    addPath(svg, "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z");
    addLine(svg, { x1: "11", y1: "18", x2: "13", y2: "18" });
  });
  var MAX_SIZE = 3840;
  var sizeInput = (label) => {
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "numeric";
    input.pattern = "[1-9][0-9]*";
    input.required = true;
    translated(() => {
      input.title = t("viewport.pixels", { max: MAX_SIZE });
      input.setAttribute("aria-label", t(label));
    });
    return input;
  };
  var widthInput = sizeInput("viewport.width");
  var heightInput = sizeInput("viewport.height");
  heightInput.enterKeyHint = "done";
  var times = document.createElement("span");
  times.textContent = "\xD7";
  times.setAttribute("aria-hidden", "true");
  var applySize = document.createElement("button");
  applySize.type = "button";
  applySize.className = "toolbar-button";
  titled(applySize, "viewport.apply");
  setIcon(applySize, (svg) => addPath(svg, "m5 12 5 5 9-10"));
  var cancelSize = document.createElement("button");
  cancelSize.type = "button";
  cancelSize.className = "toolbar-button";
  titled(cancelSize, "common.cancel");
  setIcon(cancelSize, (svg) => {
    addLine(svg, { x1: "6", y1: "6", x2: "18", y2: "18" });
    addLine(svg, { x1: "18", y1: "6", x2: "6", y2: "18" });
  });
  var CONSOLE_HEIGHT = 132;
  var consoleOpen = false;
  var consoleEntries = null;
  var problems = document.createElement("button");
  problems.type = "button";
  problems.className = "problems";
  problems.hidden = true;
  problems.setAttribute("aria-controls", "console");
  problems.setAttribute("aria-expanded", "false");
  var errorCount = document.createElement("span");
  errorCount.className = "problem-errors";
  var warningCount = document.createElement("span");
  warningCount.className = "problem-warnings";
  problems.append(errorCount, warningCount);
  omnibox.append(address, problems);
  var consolePanel = document.createElement("section");
  consolePanel.id = "console";
  consolePanel.className = "console";
  consolePanel.hidden = true;
  var consoleHeader = document.createElement("p");
  consoleHeader.className = "console-header";
  var consoleList = document.createElement("ol");
  consoleList.className = "console-list";
  consoleList.tabIndex = 0;
  consoleList.setAttribute("role", "log");
  consolePanel.append(consoleHeader, consoleList);
  translated(() => {
    consolePanel.setAttribute("aria-label", t("console.label"));
    consoleHeader.textContent = t("console.header");
    consoleList.setAttribute("aria-label", t("console.list"));
  });
  var dialogMessage = document.createElement("span");
  dialogMessage.className = "dialog-message";
  var dialogInput = document.createElement("input");
  dialogInput.type = "text";
  dialogInput.className = "dialog-input";
  dialogInput.autocomplete = "off";
  translated(() => dialogInput.setAttribute("aria-label", t("dialog.answer")));
  var dialogButton = (label) => {
    const button2 = document.createElement("button");
    button2.type = "button";
    button2.className = "dialog-button";
    translated(() => {
      button2.textContent = t(label);
    });
    return button2;
  };
  var dialogCancel = dialogButton("common.cancel");
  var dialogAccept = dialogButton("dialog.ok");
  var dialogRow = document.createElement("div");
  dialogRow.className = "row dialog-row";
  dialogRow.hidden = true;
  dialogRow.setAttribute("role", "alertdialog");
  translated(() => dialogRow.setAttribute("aria-label", t("dialog.label")));
  dialogRow.append(dialogMessage, dialogInput, dialogCancel, dialogAccept);
  var shownDialog = null;
  var consoleSignature = "";
  var renderConsole = () => {
    root.classList.toggle("console-open", consoleOpen);
    consolePanel.hidden = !consoleOpen;
    const signature = JSON.stringify([getLocale(), consoleEntries]);
    if (signature === consoleSignature) return;
    consoleSignature = signature;
    const atEnd = consoleList.scrollTop + consoleList.clientHeight >= consoleList.scrollHeight - 4;
    const rows = (consoleEntries ?? []).map((entry) => {
      const row = document.createElement("li");
      row.className = "console-row";
      row.dataset.level = entry.level;
      const level = document.createElement("span");
      level.className = "console-level";
      level.textContent = t(entry.level === "error" ? "console.error" : "console.warning");
      const message = document.createElement("span");
      message.className = "console-message";
      message.textContent = entry.message;
      message.title = entry.message;
      const source = document.createElement("span");
      source.className = "console-source";
      source.textContent = entry.source;
      row.append(level, message, source);
      return row;
    });
    if (consoleEntries?.length === 0) {
      const empty = document.createElement("li");
      empty.className = "console-empty";
      empty.textContent = t("console.empty");
      rows.push(empty);
    }
    consoleList.replaceChildren(...rows);
    if (atEnd) consoleList.scrollTop = consoleList.scrollHeight;
  };
  var customSize = document.createElement("form");
  customSize.className = "custom-size";
  customSize.hidden = true;
  customSize.append(widthInput, times, heightInput, applySize, cancelSize);
  var viewportChoice = (viewport) => {
    if (!viewport || viewport.mode === "auto") return "auto";
    const preset = Object.entries(VIEWPORT_PRESETS).find(([, candidate]) => candidate.width === viewport.width && candidate.height === viewport.height);
    return preset ? preset[0] : "custom";
  };
  var pageTabs = document.createElement("div");
  pageTabs.className = "page-tabs";
  pageTabs.setAttribute("role", "tablist");
  translated(() => pageTabs.setAttribute("aria-label", t("dock.pages")));
  var newTab = document.createElement("button");
  newTab.type = "button";
  newTab.className = "new-tab";
  titled(newTab, "dock.newTab");
  setIcon(newTab, (svg) => {
    addLine(svg, { x1: "12", y1: "5", x2: "12", y2: "19" });
    addLine(svg, { x1: "5", y1: "12", x2: "19", y2: "12" });
  });
  var pageLabel = (tab) => {
    if (tab.title) return tab.title;
    if (tab.url === "about:blank") return t("dock.newTab");
    try {
      return new URL(tab.url).host || tab.url;
    } catch {
      return tab.url;
    }
  };
  var pageTabsSignature = "";
  var renderPageTabs = (selected, disabled) => {
    newTab.hidden = !selected;
    newTab.disabled = disabled;
    const items = selected?.tabs ?? [];
    const signature = JSON.stringify([getLocale(), items.map((tab) => [tab.id, pageLabel(tab), tab.url, tab.active]), disabled]);
    if (signature === pageTabsSignature) return;
    pageTabsSignature = signature;
    const focused = pageTabs.contains(document.activeElement) ? document.activeElement : null;
    pageTabs.replaceChildren(...items.map((tab) => {
      const item = document.createElement("div");
      item.className = "page-tab";
      item.dataset.active = String(tab.active);
      const select = document.createElement("button");
      select.type = "button";
      select.className = "page-tab-select";
      select.setAttribute("role", "tab");
      select.setAttribute("aria-selected", String(tab.active));
      select.tabIndex = tab.active ? 0 : -1;
      select.dataset.id = tab.id;
      select.disabled = disabled;
      select.title = tab.url === "about:blank" ? pageLabel(tab) : `${pageLabel(tab)}
${tab.url}`;
      const label = document.createElement("span");
      label.textContent = pageLabel(tab);
      select.append(label);
      const close = document.createElement("button");
      close.type = "button";
      close.className = "page-tab-close";
      close.tabIndex = tab.active ? 0 : -1;
      close.dataset.id = tab.id;
      close.disabled = disabled;
      close.title = t("dock.closeTab", { page: pageLabel(tab) });
      close.setAttribute("aria-label", close.title);
      setIcon(close, (svg) => {
        addLine(svg, { x1: "7", y1: "7", x2: "17", y2: "17" });
        addLine(svg, { x1: "17", y1: "7", x2: "7", y2: "17" });
      });
      item.append(select, close);
      return item;
    }));
    if (focused?.dataset.id) {
      pageTabs.querySelector(`.${focused.className}[data-id="${CSS.escape(focused.dataset.id)}"]`)?.focus();
    }
  };
  var chatDirectory = null;
  var chatSession = null;
  var followPending = true;
  var currentChat = () => chatDirectory && chatSession?.id ? { directory: chatDirectory, sessionId: chatSession.id, title: chatSession.title || chatSession.id } : null;
  var scopeForChat = (chat) => chat ? state?.scopes.find((scope) => scope.directory === chat.directory && scope.sessionId === chat.sessionId) ?? null : null;
  var chatButton = document.createElement("button");
  chatButton.type = "button";
  chatButton.className = "chat-button";
  translated(() => {
    chatButton.textContent = t("dock.openForChat");
  });
  chatButton.hidden = true;
  var divider = () => {
    const element = document.createElement("span");
    element.className = "divider";
    element.setAttribute("aria-hidden", "true");
    return element;
  };
  var viewportGroup = document.createElement("div");
  viewportGroup.className = "viewport-group";
  viewportGroup.setAttribute("role", "group");
  translated(() => viewportGroup.setAttribute("aria-label", t("viewport.group")));
  viewportGroup.append(mobileToggle, viewportSelect, rotate);
  var tabStrip = document.createElement("div");
  tabStrip.className = "row tab-strip";
  tabStrip.append(scopeSelect, divider(), pageTabs, newTab, status, chatButton);
  var navigationRow = document.createElement("div");
  navigationRow.className = "row navigation-row";
  navigationRow.append(back, forward, reload, omnibox, customSize, divider(), viewportGroup, divider(), devtoolsToggle, selectCompatibility, keyboardToggle);
  root.append(tabStrip, navigationRow, dialogRow, consolePanel);
  document.body.append(typingField);
  var requestedHeight = null;
  var syncHeight = () => {
    if (!root.clientWidth) return;
    const height = Math.ceil((dialogRow.hidden ? navigationRow : dialogRow).getBoundingClientRect().bottom) + (consoleOpen ? CONSOLE_HEIGHT : 0);
    if (height === requestedHeight) return;
    requestedHeight = height;
    void host.setHeight(height).catch(() => {
      requestedHeight = null;
    });
  };
  var state = null;
  var requestPending = false;
  var refreshPending = false;
  var commandError = null;
  var serviceError = null;
  var addressDirty = false;
  var scopeOptionsSignature = "";
  var parseState = (body) => {
    const value = JSON.parse(body);
    if (!value || typeof value !== "object" || !Array.isArray(value.scopes)) throw new Error("Invalid browser state");
    if (!Number.isInteger(value.generation) || value.generation < 0) throw new Error("Invalid browser generation");
    return value;
  };
  var scopeLabel = (scope) => {
    const parts = String(scope.directory ?? "").split(/[\\/]/).filter(Boolean);
    const directory = parts.at(-1) ?? t("dock.project");
    const session = String(scope.sessionId ?? "unknown");
    return `${directory} \xB7 ${session.length > 12 ? `${session.slice(0, 12)}\u2026` : session}`;
  };
  var errorFromBody = (body) => {
    try {
      const error = JSON.parse(body)?.error;
      return typeof error === "string" && error ? error : null;
    } catch (error) {
      if (error instanceof SyntaxError) return null;
      throw error;
    }
  };
  var dockUsable = () => state?.controller === "none" || state?.viewerInControl === true;
  var render = () => {
    const scopes = state?.scopes ?? [];
    const selected = scopes.find((scope) => scope.id === state?.selectedScopeId) ?? null;
    const usable = dockUsable();
    scopeSelect.hidden = scopes.length < 2;
    scopeSelect.disabled = requestPending || !usable;
    const chat = currentChat();
    chatButton.hidden = !chat || Boolean(scopeForChat(chat));
    chatButton.disabled = requestPending || !usable;
    if (chat) chatButton.title = t("dock.openForChatTitle", { chat: chat.title });
    const options = scopes.map((scope) => [String(scope.id), scopeLabel(scope)]);
    const signature = JSON.stringify(options);
    if (signature !== scopeOptionsSignature) {
      scopeOptionsSignature = signature;
      scopeSelect.replaceChildren(...options.map(([id, label]) => new Option(label, id)));
    }
    if (!requestPending) scopeSelect.value = selected ? String(selected.id) : "";
    const page = selected?.title || (selected?.url === "about:blank" ? "" : selected?.url);
    scopeSelect.title = selected ? `${page ? `${page} \u2014 ` : ""}${selected.directory} \xB7 ${selected.sessionId}` : "";
    if (!addressDirty) address.value = selected?.url === "about:blank" ? "" : String(selected?.url ?? "");
    const disabled = requestPending || !selected || !usable;
    renderPageTabs(selected, disabled);
    back.disabled = disabled || !selected.canGoBack;
    forward.disabled = disabled || !selected.canGoForward;
    drawReload(selected?.isLoading === true);
    reload.disabled = disabled;
    address.disabled = disabled;
    selectCompatibility.disabled = disabled;
    const compatibilityEnabled = selected?.nativeSelectCompatibility === true;
    selectCompatibility.setAttribute("aria-pressed", String(compatibilityEnabled));
    const compatibilityLabel = t(compatibilityEnabled ? "dock.selectMenusOn" : "dock.selectMenusOff");
    selectCompatibility.title = compatibilityLabel;
    selectCompatibility.setAttribute("aria-label", compatibilityLabel);
    const devtoolsOpen = selected?.devtools === true;
    devtoolsToggle.disabled = disabled;
    devtoolsToggle.setAttribute("aria-pressed", String(devtoolsOpen));
    const devtoolsLabel = t(devtoolsOpen ? "dock.devtoolsOpen" : "dock.devtoolsClosed");
    devtoolsToggle.title = devtoolsLabel;
    devtoolsToggle.setAttribute("aria-label", devtoolsLabel);
    const inControl = state?.viewerInControl === true && Boolean(selected);
    if (!inControl && document.activeElement === typingField) typingField.blur();
    const typingOpen = document.activeElement === typingField;
    keyboardToggle.disabled = !inControl;
    keyboardToggle.setAttribute("aria-pressed", String(typingOpen));
    const keyboardLabel = t(typingOpen ? "dock.keyboardHide" : inControl ? "dock.keyboardType" : "dock.keyboardTakeControl");
    keyboardToggle.title = keyboardLabel;
    keyboardToggle.setAttribute("aria-label", keyboardLabel);
    const { errors = 0, warnings = 0 } = selected?.problems ?? {};
    problems.hidden = errors + warnings === 0 && !consoleOpen;
    errorCount.textContent = errors || !warnings ? `\u2715 ${formatNumber(errors)}` : "";
    warningCount.textContent = warnings ? `\u26A0 ${formatNumber(warnings)}` : "";
    problems.setAttribute("aria-expanded", String(consoleOpen));
    const problemsLabel = `${t("dock.problems", { errors, warnings })} ${t(consoleOpen ? "dock.problemsHide" : "dock.problemsShow")}`;
    problems.title = problemsLabel;
    problems.setAttribute("aria-label", problemsLabel);
    renderConsole();
    const dialog = selected?.dialog ?? null;
    dialogRow.hidden = !dialog;
    const dialogSignature = JSON.stringify(dialog);
    const dialogText = dialog ? dialog.message || t("dialog.confirm") : "";
    if (dialogMessage.textContent !== dialogText) dialogMessage.textContent = dialogText;
    if (dialog && dialogSignature !== shownDialog) {
      dialogMessage.title = dialog.message;
      dialogInput.hidden = dialog.type !== "prompt";
      dialogInput.value = dialog.defaultPrompt;
      dialogCancel.hidden = dialog.type === "alert";
    }
    shownDialog = dialog ? dialogSignature : null;
    dialogAccept.disabled = dialogCancel.disabled = dialogInput.disabled = requestPending || !usable;
    const viewport = selected?.viewport ?? null;
    const choice = viewportChoice(viewport);
    currentCustomOption.textContent = choice === "custom" ? t("viewport.current", { width: pixels(viewport.width), height: pixels(viewport.height) }) : "";
    if (customSize.hidden) viewportSelect.value = choice === "custom" ? "current" : choice;
    viewportSelect.disabled = disabled || !viewport;
    viewportSelect.title = t(viewport?.mode === "fixed" && viewport.source === "agent" ? "viewport.agentChose" : "viewport.size");
    rotate.hidden = viewport?.mode !== "fixed";
    rotate.disabled = disabled;
    mobileToggle.disabled = disabled || !viewport;
    mobileToggle.setAttribute("aria-pressed", String(viewport?.mobile === true));
    let statusState = "ready";
    let statusMessage = "";
    let statusTitle = t("status.ready");
    const notice = state?.notice ? `${scopeLabel(state.notice)}: ${state.notice.message}` : null;
    if (commandError || serviceError || notice || selected?.nativeSelectCompatibilityError) {
      statusState = "error";
      statusMessage = commandError ?? serviceError ?? notice ?? selected.nativeSelectCompatibilityError;
      statusTitle = statusMessage;
    } else if (!selected) {
      statusState = "waiting";
      statusMessage = t(currentChat() ? "status.waitingForChat" : "status.waiting");
      statusTitle = t("status.waitingTitle");
    } else if (state.controller === "user") {
      statusState = "user";
      statusTitle = t(state.viewerInControl ? "status.youControl" : "status.otherControls");
    } else if (!usable) {
      statusState = "agent";
      statusTitle = t("status.agent");
    }
    status.dataset.state = statusState;
    status.dataset.message = statusMessage ? "true" : "false";
    status.textContent = statusMessage;
    status.title = statusTitle;
    status.setAttribute("aria-label", statusTitle);
    status.dataset.quiet = String(statusState === "ready" || statusState === "user" && usable);
  };
  var request = async (path, payload) => {
    requestPending = true;
    commandError = null;
    render();
    try {
      const result = await host.serviceRequest(withLocale({
        method: "POST",
        path,
        body: JSON.stringify(payload)
      }));
      if (result.status < 200 || result.status >= 300) {
        throw new Error(errorFromBody(result.body) ?? t("dock.serviceStatus", { status: result.status }));
      }
      state = parseState(result.body);
      return true;
    } catch (error) {
      commandError = error instanceof Error ? error.message : t("dock.commandFailed");
      return false;
    } finally {
      requestPending = false;
      render();
    }
  };
  var viewerTheme = null;
  var reportedViewer = null;
  var syncViewer = () => {
    const payload = JSON.stringify({ devicePixelRatio: window.devicePixelRatio || 1, ...viewerTheme ? { theme: viewerTheme } : {} });
    if (`${getLocale()} ${payload}` === reportedViewer) return;
    reportedViewer = `${getLocale()} ${payload}`;
    void host.serviceRequest(withLocale({ method: "POST", path: "/browser/viewer", body: payload })).then((result) => {
      if (result.status !== 200) reportedViewer = null;
    }, () => {
      reportedViewer = null;
    });
  };
  var watchPixelRatio = () => {
    window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener("change", () => {
      syncViewer();
      watchPixelRatio();
    }, { once: true });
  };
  watchPixelRatio();
  var lastCopyId = null;
  var offerCopy = (copy) => {
    if (!copy || copy.id === lastCopyId) return;
    lastCopyId = copy.id;
    if (copy.text === null) {
      void host.toast({ kind: "error", message: t("dock.copyTooLong") }).catch(() => {
      });
      return;
    }
    if (!copy.text) {
      void host.toast({ kind: "info", message: t("dock.copySelectFirst") }).catch(() => {
      });
      return;
    }
    void host.writeClipboard(copy.text).catch(() => host.toast({ kind: "info", message: t("dock.copyReady"), copy: { text: copy.text } })).catch(() => {
    });
  };
  var refresh = async () => {
    if (refreshPending || requestPending) return;
    refreshPending = true;
    try {
      const result = await host.serviceRequest(withLocale({ method: "GET", path: "/browser/state", ...consoleOpen ? { query: { problems: "1" } } : {} }));
      if (result.status === 200) {
        state = parseState(result.body);
        if (consoleOpen && Array.isArray(state.consoleProblems)) consoleEntries = state.consoleProblems;
        serviceError = null;
        syncViewer();
        offerCopy(state.copy);
        followChat();
        render();
      }
    } catch (error) {
      serviceError = error instanceof Error ? error.message : t("dock.serviceUnavailable");
      render();
    } finally {
      refreshPending = false;
    }
  };
  problems.addEventListener("click", () => {
    consoleOpen = !consoleOpen;
    consoleEntries = null;
    render();
    syncHeight();
    void refresh();
  });
  back.addEventListener("click", () => {
    if (!state) return;
    void request("/browser/back", { generation: state.generation }).then((succeeded) => {
      if (!succeeded) return;
      addressDirty = false;
      render();
    });
  });
  forward.addEventListener("click", () => {
    if (!state) return;
    void request("/browser/forward", { generation: state.generation }).then((succeeded) => {
      if (!succeeded) return;
      addressDirty = false;
      render();
    });
  });
  reload.addEventListener("click", () => {
    if (!state) return;
    const loading = state.scopes.find((scope) => scope.id === state.selectedScopeId)?.isLoading === true;
    void request(loading ? "/browser/stop" : "/browser/reload", { generation: state.generation }).then((succeeded) => {
      if (!succeeded) return;
      addressDirty = false;
      render();
    });
  });
  var followChat = () => {
    if (!followPending || !state || requestPending) return;
    const scope = scopeForChat(currentChat());
    if (!scope) return;
    if (scope.id === state.selectedScopeId) {
      followPending = false;
      return;
    }
    if (!dockUsable()) return;
    followPending = false;
    void request("/browser/select", { scopeId: scope.id, generation: state.generation }).then((succeeded) => {
      if (succeeded) addressDirty = false;
      render();
    });
  };
  var answerDialog = (accept) => {
    if (!state || dialogRow.hidden) return;
    const text = accept && !dialogInput.hidden ? { text: dialogInput.value } : {};
    void request("/browser/dialog", { accept, ...text, generation: state.generation });
  };
  dialogAccept.addEventListener("click", () => answerDialog(true));
  dialogCancel.addEventListener("click", () => answerDialog(false));
  dialogInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();
    answerDialog(event.key === "Enter");
  });
  chatButton.addEventListener("click", () => {
    const chat = currentChat();
    if (!state || !chat) return;
    void request("/browser/scope", { directory: chat.directory, sessionId: chat.sessionId, generation: state.generation }).then((succeeded) => {
      if (succeeded) addressDirty = false;
      render();
    });
  });
  host.onDirectory((directory) => {
    if (directory === chatDirectory) return;
    chatDirectory = directory;
    followPending = true;
    render();
  });
  host.onSession((session) => {
    if (session?.id !== chatSession?.id) followPending = true;
    chatSession = session;
    render();
  });
  var tabCommand = (path, payload) => {
    if (!state) return;
    void request(path, { ...payload, generation: state.generation }).then((succeeded) => {
      if (!succeeded) return;
      addressDirty = false;
      render();
    });
  };
  pageTabs.addEventListener("click", (event) => {
    const button2 = event.target.closest("button");
    if (!button2?.dataset.id) return;
    if (button2.classList.contains("page-tab-close")) tabCommand("/browser/tabs/close", { tabId: button2.dataset.id });
    else if (button2.getAttribute("aria-selected") !== "true") tabCommand("/browser/tabs/select", { tabId: button2.dataset.id });
  });
  pageTabs.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" || !event.target.matches(".page-tab-select")) return;
    const buttons = [...pageTabs.querySelectorAll(".page-tab-select")];
    const step = event.key === "ArrowRight" ? 1 : -1;
    event.preventDefault();
    buttons[(buttons.indexOf(event.target) + step + buttons.length) % buttons.length]?.focus();
  });
  newTab.addEventListener("click", () => tabCommand("/browser/tabs/new", {}));
  scopeSelect.addEventListener("change", () => {
    if (!state || requestPending || !dockUsable()) return;
    void request("/browser/select", { scopeId: scopeSelect.value, generation: state.generation }).then((succeeded) => {
      if (succeeded) addressDirty = false;
      render();
    });
  });
  devtoolsToggle.addEventListener("click", () => {
    if (!state) return;
    const selected = state.scopes.find((scope) => scope.id === state.selectedScopeId);
    if (!selected) return;
    void request("/browser/devtools", { open: selected.devtools !== true, generation: state.generation });
  });
  selectCompatibility.addEventListener("click", () => {
    if (!state) return;
    const selected = state.scopes.find((scope) => scope.id === state.selectedScopeId);
    if (!selected) return;
    void request("/browser/select-compatibility", {
      enabled: selected.nativeSelectCompatibility !== true,
      generation: state.generation
    });
  });
  address.addEventListener("input", () => {
    addressDirty = true;
  });
  var selectAddressOnClick = false;
  address.addEventListener("pointerdown", () => {
    selectAddressOnClick = document.activeElement !== address;
  });
  address.addEventListener("click", () => {
    if (selectAddressOnClick) address.select();
    selectAddressOnClick = false;
  });
  var navigate = () => {
    if (!state || !address.value.trim()) return;
    const url = address.value.trim();
    void request("/browser/navigate", { url, generation: state.generation }).then((succeeded) => {
      if (!succeeded) return;
      addressDirty = false;
      render();
    });
  };
  address.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      navigate();
      return;
    }
    if (event.key !== "Escape") return;
    addressDirty = false;
    render();
  });
  var selectedViewport = () => state?.scopes.find((scope) => scope.id === state.selectedScopeId)?.viewport ?? null;
  var setViewport = (viewport) => {
    if (!state) return;
    void request("/browser/viewport", { ...viewport, generation: state.generation });
  };
  var closeCustomSize = () => {
    customSize.hidden = true;
    omnibox.hidden = false;
    render();
  };
  viewportSelect.addEventListener("change", () => {
    const current2 = selectedViewport();
    if (!current2) return;
    if (viewportSelect.value === "custom") {
      widthInput.value = String(current2.width);
      heightInput.value = String(current2.height);
      omnibox.hidden = true;
      customSize.hidden = false;
      widthInput.focus();
      widthInput.select();
      return;
    }
    const preset = VIEWPORT_PRESETS[viewportSelect.value];
    setViewport(preset ? { mode: "fixed", width: preset.width, height: preset.height, mobile: preset.mobile } : { mode: "auto", mobile: current2.mobile });
  });
  rotate.addEventListener("click", () => {
    const current2 = selectedViewport();
    if (current2?.mode !== "fixed") return;
    setViewport({ mode: "fixed", width: current2.height, height: current2.width, mobile: current2.mobile });
  });
  mobileToggle.addEventListener("click", () => {
    const current2 = selectedViewport();
    if (!current2) return;
    setViewport(current2.mode === "fixed" ? { mode: "fixed", width: current2.width, height: current2.height, mobile: !current2.mobile } : { mode: "auto", mobile: !current2.mobile });
  });
  var applyCustomSize = () => {
    const current2 = selectedViewport();
    for (const input of [widthInput, heightInput]) input.setCustomValidity(Number(input.value) > MAX_SIZE ? input.title : "");
    if (!current2 || !customSize.reportValidity()) return;
    customSize.hidden = true;
    omnibox.hidden = false;
    setViewport({ mode: "fixed", width: Number(widthInput.value), height: Number(heightInput.value), mobile: current2.mobile });
  };
  applySize.addEventListener("click", applyCustomSize);
  cancelSize.addEventListener("click", closeCustomSize);
  customSize.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeCustomSize();
    } else if (event.key === "Enter" && (event.target === widthInput || event.target === heightInput)) {
      event.preventDefault();
      applyCustomSize();
    }
  });
  var NO_MODIFIERS = Object.freeze({ alt: false, ctrl: false, meta: false, shift: false });
  var keyPress = (key) => ["down", "up"].map((action) => ({ type: "key", action, key, code: key, modifiers: NO_MODIFIERS }));
  var typing = Promise.resolve();
  var sendTyping = (events) => {
    if (!events.length) return;
    typing = typing.then(async () => {
      if (!state) return;
      const result = await host.serviceRequest(withLocale({
        method: "POST",
        path: "/browser/type",
        body: JSON.stringify({ events, generation: state.generation })
      }));
      if (result.status !== 204) throw new Error(errorFromBody(result.body) ?? t("dock.serviceStatus", { status: result.status }));
    }).catch((error) => {
      commandError = error instanceof Error ? error.message : t("dock.typingFailed");
      render();
    });
  };
  var typed = "";
  typingField.addEventListener("input", () => {
    const next = typingField.value;
    let common = 0;
    while (common < typed.length && common < next.length && typed[common] === next[common]) common += 1;
    const events = [];
    for (let index = typed.length; index > common; index -= 1) events.push(...keyPress("Backspace"));
    next.slice(common).split("\n").forEach((line, index) => {
      if (index > 0) events.push(...keyPress("Enter"));
      if (line) events.push({ type: "text", text: line });
    });
    typed = next.includes("\n") ? "" : next;
    if (!typed) typingField.value = "";
    sendTyping(events);
  });
  typingField.addEventListener("keydown", (event) => {
    if (event.key === "Backspace" && !typingField.value) sendTyping(keyPress("Backspace"));
  });
  typingField.addEventListener("focus", render);
  typingField.addEventListener("blur", () => {
    typed = "";
    typingField.value = "";
    render();
  });
  keyboardToggle.addEventListener("mousedown", (event) => event.preventDefault());
  keyboardToggle.addEventListener("click", () => {
    if (document.activeElement === typingField) typingField.blur();
    else typingField.focus();
  });
  var mounted = false;
  host.onReady((context) => {
    applyHostReady(context, document.documentElement);
    const { tokens } = context.theme;
    viewerTheme = {
      mode: context.theme.mode,
      elevated: tokens.elevated,
      elevatedForeground: tokens.elevatedForeground,
      border: tokens.border,
      hover: tokens.hover,
      muted: tokens.muted,
      font: tokens.font,
      radius: tokens.radius
    };
    if (mounted) return;
    mounted = true;
    render();
    const rows = new ResizeObserver(syncHeight);
    rows.observe(tabStrip);
    rows.observe(navigationRow);
    rows.observe(dialogRow);
    void refresh();
    window.setInterval(() => {
      void refresh();
    }, 1e3);
  });
})();
