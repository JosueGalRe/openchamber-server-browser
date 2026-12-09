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
          const dropped2 = chunks.shift();
          queued -= dropped2?.length ?? 0;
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
  var isGuestPopoverRequest = (request) => {
    try {
      if (String(request.id) !== request.id || !GUEST_POPOVER_ID.test(request.id) || !Number.isFinite(request.anchor.x) || Math.abs(request.anchor.x) > GUEST_POPOVER_COORDINATE_MAX || !Number.isFinite(request.anchor.y) || Math.abs(request.anchor.y) > GUEST_POPOVER_COORDINATE_MAX || !Number.isFinite(request.anchor.width) || !Number.isFinite(request.anchor.height) || request.anchor.width <= 0 || request.anchor.height <= 0 || request.anchor.width > GUEST_POPOVER_COORDINATE_MAX || request.anchor.height > GUEST_POPOVER_COORDINATE_MAX || !Number.isInteger(request.width) || request.width < GUEST_POPOVER_WIDTH_MIN || request.width > GUEST_POPOVER_WIDTH_MAX || !Number.isInteger(request.height) || request.height < GUEST_POPOVER_HEIGHT_MIN || request.height > GUEST_POPOVER_HEIGHT_MAX || request.side !== void 0 && !GUEST_POPOVER_SIDES.includes(request.side) || request.focus !== void 0 && request.focus !== true && request.focus !== false || !hasBoundedJsonTree(request.data) || !isFiniteJson(request.data))
        return false;
      return JSON.stringify(request.data).length <= GUEST_POPOVER_DATA_MAX;
    } catch {
      return false;
    }
  };

  // node_modules/@openchamber/sdk/dist/navigation.js
  var GUEST_COMMIT_SHA = /^[0-9a-f]{7,64}$/i;
  var isGuestCommitSha = (value) => GUEST_COMMIT_SHA.test(value);
  var GUEST_WALKTHROUGH_BASE_MAX = 255;
  var guestNavigationCalls = (request, nextId2, refuse) => ({
    openCommit: (sha) => isGuestCommitSha(sha) ? request({ channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION, type: "open-commit", id: nextId2(), payload: { sha } }) : refuse("Commit id must be 7 to 64 hex characters."),
    openWalkthrough: ({ base }) => {
      const trimmed = base.trim();
      if (!trimmed || trimmed.length > GUEST_WALKTHROUGH_BASE_MAX)
        return refuse(`Base must contain 1 to ${GUEST_WALKTHROUGH_BASE_MAX} characters.`);
      return request({ channel: OPENCHAMBER_SDK_CHANNEL, v: OPENCHAMBER_SDK_API_VERSION, type: "open-walkthrough", id: nextId2(), payload: { base: trimmed } });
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
  var clampAttachRequest = (request) => {
    const id = request.id.trim().slice(0, GUEST_ATTACH_ID_MAX);
    const title = request.title.trim().slice(0, GUEST_ATTACH_TITLE_MAX);
    const url = request.url.trim().slice(0, GUEST_ATTACH_URL_MAX);
    const text = request.text?.trim().slice(0, GUEST_ATTACH_TEXT_MAX);
    const author = request.author?.trim().slice(0, GUEST_ATTACH_AUTHOR_MAX);
    const kind = request.kind === "pull" ? "pull" : "issue";
    const next = {
      providerId: request.providerId.trim(),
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
      const head = clampBranch(request.branches?.head);
      const base = clampBranch(request.branches?.base);
      if (head && base) {
        next.branches = { head, base };
      }
    }
    if (isAttachData(request.data)) {
      next.data = request.data;
    }
    return next;
  };
  var clampStartSessionRequest = (request) => {
    const next = clampAttachRequest(request);
    if (request.projectId)
      next.projectId = request.projectId;
    if (request.navigation)
      next.navigation = request.navigation;
    if (request.worktree) {
      next.worktree = request.worktree;
    }
    return next;
  };
  var clampPromptRequest = (request) => {
    const next = {
      text: request.text.trim().slice(0, GUEST_COMPOSE_TEXT_MAX)
    };
    if (request.send) {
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
        const timer2 = setTimeout(() => {
          pending.delete(message.id);
          reject(new HostRequestError("HOST_TIMEOUT", "Host did not answer in time."));
        }, timeoutMs);
        pending.set(message.id, { resolve, reject, timer: timer2 });
        post(message);
      });
    };
    const request = (message) => send(message).then(() => void 0);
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
        await request({ ...envelope, type: "workspace-subscribe", id: nextId(ids), payload: { subscriptionId, query } });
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
        await request({ ...envelope, type: "shells-subscribe", id: nextId(ids), payload: { subscriptionId, scope } });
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
    const closePopover = (id, reason) => lastReady?.features?.popovers !== true && !(lastReady?.surface === "popover" && lastReady.popover?.id === id) ? Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support popovers.")) : request({ ...envelope, type: "popover-close", id: nextId(ids), payload: reason ? { id, reason } : { id } });
    const setPopoverAnchorActive = (id, active2) => lastReady?.features?.popovers !== true && !(lastReady?.surface === "popover" && lastReady.popover?.id === id) ? Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support popovers.")) : request({ ...envelope, type: "popover-anchor", id: nextId(ids), payload: { id, active: active2 } });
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
        const cursor2 = options2?.cursor;
        if (cursor2 !== void 0 && (!Number.isInteger(cursor2) || cursor2 < 0)) {
          throw new HostRequestError("HOST_REJECTED", "Shell output cursor must be a non-negative integer.");
        }
        const tailBytes = options2?.tailBytes;
        if (tailBytes !== void 0 && (!Number.isInteger(tailBytes) || tailBytes < 1 || tailBytes > GUEST_SHELL_OUTPUT_TAIL_MAX)) {
          throw new HostRequestError("HOST_REJECTED", `Shell output tailBytes must be an integer between 1 and ${GUEST_SHELL_OUTPUT_TAIL_MAX}.`);
        }
        const result = await send({ ...envelope, type: "shell-output", id: nextId(ids), payload: { shellId, cursor: cursor2, tailBytes } });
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
        await request({ ...envelope, type: "open-session", id: nextId(ids), payload: { sessionId } });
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
        return request({ ...envelope, type: "status-controls", id: nextId(ids), payload: { controls } });
      },
      openPopover: (payload) => {
        if (lastReady?.features?.popovers !== true) {
          return Promise.reject(new HostRequestError("UNSUPPORTED", "This host does not support popovers."));
        }
        if (!isGuestPopoverRequest(payload)) {
          return Promise.reject(new HostRequestError("HOST_REJECTED", "Popover requests need bounded geometry and JSON data."));
        }
        return request({ ...envelope, type: "popover-open", id: nextId(ids), payload });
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
        return request({
          channel: OPENCHAMBER_SDK_CHANNEL,
          v: OPENCHAMBER_SDK_API_VERSION,
          type: "toast",
          id: nextId(ids),
          payload: { ...payload, message }
        });
      },
      openUrl: (url) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "open-url",
        id: nextId(ids),
        payload: { url }
      }),
      ...guestNavigationCalls(request, () => nextId(ids), (message) => Promise.reject(new HostRequestError("HOST_REJECTED", message))),
      answerBlock: (text) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "block-answer",
        id: nextId(ids),
        payload: { text: text.trim().slice(0, GUEST_BLOCK_ANSWER_MAX) }
      }),
      openSurface: (surfaceId) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "open-surface",
        id: nextId(ids),
        payload: { surfaceId }
      }),
      writeClipboard: (text) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "clipboard-write",
        id: nextId(ids),
        payload: { text }
      }),
      compose: (payload) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "compose",
        id: nextId(ids),
        payload
      }),
      attach: (payload) => request({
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
      sessionLink: (payload) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "session-link",
        id: nextId(ids),
        payload: clampAttachRequest(payload)
      }),
      close: () => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "close",
        id: nextId(ids)
      }),
      oauthStart: () => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "oauth-start",
        id: nextId(ids)
      }),
      oauthDisconnect: () => request({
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
      setBadge: (count) => request({
        channel: OPENCHAMBER_SDK_CHANNEL,
        v: OPENCHAMBER_SDK_API_VERSION,
        type: "badge",
        id: nextId(ids),
        payload: { count: clampBadgeCount(count) }
      }),
      setHeight: (height) => request({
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

  // node_modules/@openchamber/sdk/dist/ui/dom.js
  var STYLE_ID = "oc-sdk-ui-style";
  var clearNode = (node) => {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  };
  var ensureStyle = (css) => {
    const existing = document.getElementById(STYLE_ID);
    if (existing instanceof HTMLStyleElement) {
      if (existing.textContent !== css) {
        existing.textContent = css;
      }
      return;
    }
    installGuestScrollbarActivity(document);
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  };
  var el = (tag, className) => {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    return node;
  };
  var button = (className) => {
    const node = el("button", className);
    node.type = "button";
    return node;
  };
  var setText = (node, text) => {
    const next = text ?? "";
    if (node.textContent !== next) {
      node.textContent = next;
    }
  };
  var setAttr = (node, name, value) => {
    if (value === void 0 || value === null || value === "") {
      node.removeAttribute(name);
    } else if (node.getAttribute(name) !== value) {
      node.setAttribute(name, value);
    }
  };

  // node_modules/@openchamber/sdk/dist/ui/button.js
  var ring = () => {
    const spinner = document.createElement("span");
    spinner.className = "oc-sdk-spinner-ring";
    spinner.setAttribute("aria-hidden", "true");
    return spinner;
  };
  var mountButton = (root2, initial) => {
    ensureStyle(UI_CSS);
    let props = initial;
    const node = button("oc-sdk oc-sdk-btn");
    const spinner = ring();
    const label = document.createElement("span");
    node.append(label);
    root2.append(node);
    const paint = () => {
      node.dataset.variant = props.variant ?? "default";
      node.dataset.size = props.size ?? "default";
      node.disabled = Boolean(props.disabled) || Boolean(props.loading);
      node.dataset.loading = props.loading ? "true" : "false";
      node.setAttribute("aria-busy", props.loading ? "true" : "false");
      if (props.loading && spinner.parentNode !== node) {
        node.prepend(spinner);
      } else if (!props.loading && spinner.parentNode === node) {
        spinner.remove();
      }
      setText(label, props.label);
    };
    const onClick = () => {
      if (props.disabled || props.loading) {
        return;
      }
      props.onClick();
    };
    node.addEventListener("click", onClick);
    paint();
    return {
      update: (next) => {
        props = { ...props, ...next };
        paint();
      },
      dispose: () => {
        node.removeEventListener("click", onClick);
        node.remove();
      }
    };
  };

  // node_modules/@openchamber/sdk/dist/ui/icons.js
  var SVG_NS = "http://www.w3.org/2000/svg";
  var ICON_PATH = {
    search: "M18.031 16.617l4.283 4.282-1.415 1.415-4.282-4.283A8.96 8.96 0 0 1 11 20c-4.968 0-9-4.032-9-9s4.032-9 9-9 9 4.032 9 9a8.96 8.96 0 0 1-1.969 5.617zm-2.006-.742A6.977 6.977 0 0 0 18 11c0-3.868-3.133-7-7-7-3.868 0-7 3.132-7 7 0 3.867 3.132 7 7 7a6.977 6.977 0 0 0 4.875-1.975l.15-.15z",
    chevron: "M12 13.172l4.95-4.95 1.414 1.414L12 16 5.636 9.636 7.05 8.222z",
    check: "M10 15.172l9.192-9.193 1.415 1.414L10 18l-6.364-6.364 1.414-1.414z",
    close: "M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95L7.05 5.636z"
  };
  var icon = (name, size, className) => {
    const node = document.createElementNS(SVG_NS, "svg");
    node.setAttribute("viewBox", "0 0 24 24");
    node.setAttribute("width", String(size));
    node.setAttribute("height", String(size));
    node.style.width = len(size);
    node.style.height = len(size);
    node.setAttribute("aria-hidden", "true");
    node.setAttribute("fill", "currentColor");
    if (className) {
      node.setAttribute("class", className);
    }
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", ICON_PATH[name]);
    node.append(path);
    return node;
  };

  // node_modules/@openchamber/sdk/dist/ui/search.js
  var mountSearchField = (root2, initial) => {
    ensureStyle(UI_CSS);
    let props = initial;
    const wrap = el("div", "oc-sdk oc-sdk-search");
    const input = el("input", "oc-sdk-input");
    input.type = "text";
    input.spellcheck = false;
    input.autocomplete = "off";
    input.setAttribute("role", "searchbox");
    const clear = button("oc-sdk-search-clear");
    clear.append(icon("close", 14));
    clear.tabIndex = -1;
    wrap.append(icon("search", 16, "oc-sdk-search-icon"), input, clear);
    root2.append(wrap);
    const paint = () => {
      const placeholder = props.placeholder ?? "Search";
      setAttr(input, "placeholder", placeholder);
      input.setAttribute("aria-label", props.label ?? placeholder);
      clear.setAttribute("aria-label", "Clear search");
      if (input.value !== props.value) {
        input.value = props.value;
      }
      wrap.dataset.active = props.value.trim() === "" ? "false" : "true";
    };
    const clearValue = () => {
      if (props.value !== "") {
        props.onChange("");
      }
      input.focus();
    };
    const onInput = () => {
      props.onChange(input.value);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape" && input.value !== "") {
        event.preventDefault();
        clearValue();
      }
    };
    input.addEventListener("input", onInput);
    input.addEventListener("keydown", onKeyDown);
    clear.addEventListener("click", clearValue);
    paint();
    if (props.autofocus) {
      input.focus();
    }
    return {
      update: (next) => {
        props = { ...props, ...next };
        paint();
      },
      dispose: () => {
        input.removeEventListener("input", onInput);
        input.removeEventListener("keydown", onKeyDown);
        clear.removeEventListener("click", clearValue);
        wrap.remove();
      }
    };
  };

  // node_modules/@openchamber/sdk/dist/ui/navigation.js
  var navigationKey = (event, axis = "vertical") => {
    const [next, previous] = axis === "vertical" ? ["ArrowDown", "ArrowUp"] : ["ArrowRight", "ArrowLeft"];
    if (event.key === next || event.ctrlKey && event.key.toLowerCase() === "n")
      return "next";
    if (event.key === previous || event.ctrlKey && event.key.toLowerCase() === "p")
      return "previous";
    if (event.key === "Home")
      return "first";
    if (event.key === "End")
      return "last";
    return null;
  };
  var moveListSelection = (items, currentId, key) => {
    const enabled = items.filter((item) => !item.disabled);
    if (enabled.length === 0) {
      return null;
    }
    const first = enabled[0];
    const last = enabled[enabled.length - 1];
    if (key === "first" || !first || !last) {
      return first?.id ?? null;
    }
    if (key === "last") {
      return last.id;
    }
    const index = enabled.findIndex((item) => item.id === currentId);
    if (index === -1) {
      return key === "next" ? first.id : last.id;
    }
    const target = enabled[Math.min(enabled.length - 1, Math.max(0, index + (key === "next" ? 1 : -1)))];
    return target?.id ?? null;
  };

  // node_modules/@openchamber/sdk/dist/ui/tabs.js
  var mountTabs = (root2, initial) => {
    ensureStyle(UI_CSS);
    let props = initial;
    const track2 = el("div", "oc-sdk oc-sdk-tabs");
    track2.setAttribute("role", "tablist");
    root2.append(track2);
    const paint = () => {
      clearNode(track2);
      track2.dataset.track = props.trackBackground ? "true" : "false";
      for (const item of props.items) {
        const tab = button("oc-sdk-tab");
        tab.setAttribute("role", "tab");
        const active2 = item.id === props.activeId;
        tab.setAttribute("aria-selected", active2 ? "true" : "false");
        tab.tabIndex = active2 ? 0 : -1;
        tab.dataset.id = item.id;
        const label = el("span");
        label.textContent = item.label;
        tab.append(label);
        if (item.count !== void 0) {
          const count = el("span", "oc-sdk-tab-count");
          count.textContent = String(item.count);
          tab.append(count);
        }
        tab.addEventListener("click", () => {
          if (item.id !== props.activeId)
            props.onChange(item.id);
        });
        track2.append(tab);
      }
    };
    const onKeyDown = (event) => {
      const step = navigationKey(event, "horizontal");
      if (!step) {
        return;
      }
      const next = moveListSelection(props.items, props.activeId, step);
      if (next && next !== props.activeId) {
        event.preventDefault();
        props.onChange(next);
        const tab = track2.querySelector(`[data-id="${CSS.escape(next)}"]`);
        if (tab instanceof HTMLElement)
          tab.focus();
      }
    };
    track2.addEventListener("keydown", onKeyDown);
    paint();
    return {
      update: (next) => {
        props = { ...props, ...next };
        paint();
      },
      dispose: () => {
        track2.removeEventListener("keydown", onKeyDown);
        track2.remove();
      }
    };
  };

  // node_modules/@openchamber/sdk/dist/ui/empty.js
  var mountEmpty = (root2, initial) => {
    ensureStyle(UI_CSS);
    let props = initial;
    const shell = el("div", "oc-sdk oc-sdk-empty");
    const title = el("h2", "oc-sdk-empty-title");
    const body2 = el("p", "oc-sdk-empty-body");
    const slot = el("div", "oc-sdk-empty-action");
    shell.append(title, body2, slot);
    root2.append(shell);
    let action = null;
    const paint = () => {
      setText(title, props.title);
      setText(body2, props.body);
      body2.hidden = !props.body;
      slot.hidden = !props.action;
      if (!props.action) {
        action?.dispose();
        action = null;
        return;
      }
      const next = { label: props.action.label, onClick: props.action.onClick };
      if (action) {
        action.update(next);
      } else {
        action = mountButton(slot, { ...next, variant: "outline", size: "sm" });
      }
    };
    paint();
    return {
      update: (next) => {
        props = { ...props, ...next };
        paint();
      },
      dispose: () => {
        action?.dispose();
        action = null;
        shell.remove();
      }
    };
  };

  // node_modules/@openchamber/sdk/dist/ui/banner.js
  var mountBanner = (root2, initial) => {
    ensureStyle(UI_CSS);
    let props = initial;
    const node = el("div", "oc-sdk oc-sdk-banner");
    const text = el("div", "oc-sdk-banner-text");
    const title = el("div", "oc-sdk-banner-title");
    const body2 = el("div", "oc-sdk-banner-body");
    const slot = el("div", "oc-sdk-banner-action");
    text.append(title, body2);
    node.append(text, slot);
    root2.append(node);
    let action = null;
    const paint = () => {
      node.dataset.tone = props.tone;
      node.setAttribute("role", props.tone === "error" || props.tone === "warning" ? "alert" : "status");
      setText(title, props.title);
      setText(body2, props.body);
      body2.hidden = !props.body;
      slot.hidden = !props.action;
      if (!props.action) {
        action?.dispose();
        action = null;
        return;
      }
      const next = { label: props.action.label, onClick: props.action.onClick };
      if (action) {
        action.update(next);
      } else {
        action = mountButton(slot, { ...next, variant: "outline", size: "xs" });
      }
    };
    paint();
    return {
      update: (next) => {
        props = { ...props, ...next };
        paint();
      },
      dispose: () => {
        action?.dispose();
        action = null;
        node.remove();
      }
    };
  };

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
  var formatDate = (at, { locale = getLocale(), ...options } = {}) => cached("d", locale, options, () => new Intl.DateTimeFormat(locale, options)).format(at);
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
  var withLocale = (request) => ({ ...request, query: { ...request.query, locale: getLocale() } });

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

  // src/inspector-page.js
  var host = connectHost();
  var root = document.querySelector("#root");
  if (!root) throw new Error("Missing inspector root");
  var relabels = [];
  var translated = (apply) => {
    relabels.push(apply);
    apply();
  };
  followHostLocale(host, () => {
    for (const apply of relabels) apply();
  });
  var POLL_MS = 500;
  var RETRY_MS = 2e3;
  var MAX_CONSOLE_ROWS = 1e3;
  var MAX_NETWORK_ROWS = 500;
  var MAX_EXPRESSION_CHARS = 16e3;
  var LEVELS = Object.freeze({ debug: "inspector.debug", info: "inspector.info", log: "inspector.log", warning: "inspector.warning", error: "inspector.error" });
  var EVALUATION_ERRORS = Object.freeze({
    EVALUATION_TIMEOUT: "inspector.evaluationTimeout",
    EVALUATION_FAILED: "inspector.evaluationFailed",
    INVALID_REQUEST: "inspector.busy"
  });
  var REQUEST_ERRORS = Object.freeze({
    REQUEST_GONE: "inspector.requestGone",
    REQUEST_FAILED: "inspector.requestFailed"
  });
  var BODY_STATES = Object.freeze({
    "not-requested": "inspector.bodyNotRequested",
    unavailable: "inspector.bodyUnavailable",
    unsupported: "inspector.bodyUnsupported"
  });
  var element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== void 0) node.textContent = text;
    return node;
  };
  var call = async (method, path, { query, body: body2 } = {}) => {
    const result = await host.serviceRequest(withLocale({
      method,
      path,
      ...query ? { query } : {},
      ...body2 === void 0 ? {} : { body: JSON.stringify(body2) }
    }));
    let value = null;
    try {
      value = JSON.parse(result.body);
    } catch {
    }
    if (result.status === 200) return value;
    throw Object.assign(new Error(value?.error ?? t("inspector.serviceStatus", { status: result.status })), { code: value?.code ?? "SERVICE_ERROR" });
  };
  var lastSegment = (url) => {
    try {
      const { pathname, host: urlHost } = new URL(url);
      return pathname.split("/").filter(Boolean).at(-1) ?? urlHost;
    } catch {
      return url;
    }
  };
  var formatBytes = (bytes) => {
    if (!Number.isFinite(bytes)) return "";
    if (bytes < 1024) return `${formatNumber(bytes)} B`;
    const tenth = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
    if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, tenth)} KB`;
    return `${formatNumber(bytes / (1024 * 1024), tenth)} MB`;
  };
  var formatTime = (timestamp) => formatDate(timestamp, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  var header = element("header", "header");
  var titleRow = element("div", "title-row");
  var status = element("p", "status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  var heading = element("h1", "");
  titleRow.append(heading, status);
  var toolbar = element("div", "toolbar");
  var tabsHost = element("div");
  var filterHost = element("div", "filter");
  var clearHost = element("div");
  var dropped = element("span", "dropped");
  toolbar.append(tabsHost, filterHost, clearHost, dropped);
  var hint = element("p", "hint");
  header.append(titleRow, toolbar, hint);
  var bannerHost = element("div", "banner");
  var body = element("main", "body");
  var emptyHost = element("div", "empty");
  emptyHost.hidden = true;
  var emptyState = mountEmpty(emptyHost, { title: "", body: "" });
  var consoleView = element("section", "view console-view");
  var consoleList = element("div", "console-list");
  consoleList.setAttribute("role", "log");
  var repl = element("form", "repl");
  var expressionInput = element("textarea", "mono");
  expressionInput.rows = 2;
  expressionInput.spellcheck = false;
  var replError = element("p", "repl-error");
  replError.setAttribute("role", "alert");
  var replActions = element("div", "repl-actions");
  var previousHost = element("div");
  var nextHost = element("div");
  var runHost = element("div");
  var runHint = element("p", "hint");
  replActions.append(previousHost, nextHost, runHost, runHint);
  repl.append(expressionInput, replError, replActions);
  consoleView.append(consoleList, repl);
  var networkView = element("section", "view network-view");
  networkView.hidden = true;
  var networkLayout = element("div", "network-layout");
  var networkList = element("div", "network-list");
  networkList.tabIndex = 0;
  networkList.setAttribute("role", "listbox");
  var networkHead = element("div", "network-head");
  networkHead.setAttribute("aria-hidden", "true");
  var columns = ["inspector.method", "inspector.status", "inspector.url", "inspector.type", "inspector.size", "inspector.time"];
  for (const label of columns) networkHead.append(element("span", "", label));
  networkList.append(networkHead);
  var details = element("aside", "details");
  details.hidden = true;
  translated(() => {
    document.title = t("inspector.title");
    heading.textContent = t("inspector.title");
    hint.textContent = t("inspector.hint");
    emptyState.update({ title: t("inspector.emptyTitle"), body: t("inspector.emptyBody") });
    consoleView.setAttribute("aria-label", t("inspector.console"));
    consoleList.setAttribute("aria-label", t("inspector.consoleMessages"));
    expressionInput.placeholder = t("inspector.runPlaceholder");
    expressionInput.setAttribute("aria-label", t("inspector.runLabel"));
    runHint.textContent = t("inspector.runHint");
    networkView.setAttribute("aria-label", t("inspector.network"));
    networkList.setAttribute("aria-label", t("inspector.requests"));
    columns.forEach((label, index) => {
      networkHead.children[index].textContent = t(label);
    });
    details.setAttribute("aria-label", t("inspector.details"));
  });
  networkLayout.append(networkList, details);
  networkView.append(networkLayout);
  body.append(emptyHost, consoleView, networkView);
  root.append(header, bannerHost, body);
  var captureId = null;
  var cursor = 0;
  var view = "console";
  var filter = "";
  var polling = false;
  var starting = false;
  var timer = null;
  var tabLabel = "";
  var noticeUntil = 0;
  var droppedConsole = 0;
  var droppedNetwork = 0;
  var consoleCount = 0;
  var running = false;
  var selectedRequest = null;
  var detailsToken = 0;
  var networkRows = /* @__PURE__ */ new Map();
  var history = [];
  var historyIndex = 0;
  var tabs = mountTabs(tabsHost, {
    items: [{ id: "console", label: t("inspector.console"), count: 0 }, { id: "network", label: t("inspector.network"), count: 0 }],
    activeId: view,
    onChange: (next) => {
      view = next;
      consoleView.hidden = view !== "console";
      networkView.hidden = view !== "network";
      tabs.update({ activeId: view });
      renderCounts();
    }
  });
  var filterField = mountSearchField(filterHost, {
    value: "",
    placeholder: t("inspector.filter"),
    label: t("inspector.filterLabel"),
    onChange: (value) => {
      filter = value.trim().toLowerCase();
      filterField.update({ value });
      for (const row of consoleList.children) row.hidden = !matches(row);
      for (const entry of networkRows.values()) entry.element.hidden = !matches(entry.element);
    }
  });
  var matches = (node) => !filter || node.dataset.search.includes(filter);
  var tabCounts = "";
  var renderCounts = () => {
    const counts = `${consoleCount} ${networkRows.size}`;
    if (counts !== tabCounts) {
      tabCounts = counts;
      const focusedId = tabsHost.contains(document.activeElement) ? document.activeElement.dataset.id : null;
      tabs.update({ items: [
        { id: "console", label: t("inspector.console"), count: consoleCount },
        { id: "network", label: t("inspector.network"), count: networkRows.size }
      ] });
      for (const tab of tabsHost.querySelectorAll('[role="tab"]')) if (tab.dataset.id === focusedId) tab.focus();
    }
    const omitted = view === "console" ? droppedConsole : droppedNetwork;
    dropped.textContent = omitted > 0 ? t("inspector.omitted", { n: omitted }) : "";
  };
  var statusText = () => t("inspector.starting");
  var setStatus = (text) => {
    if (Date.now() < noticeUntil) return;
    statusText = text;
    status.textContent = text();
  };
  var banner = null;
  var bannerProps = null;
  var showBanner = (props) => {
    banner?.dispose();
    bannerProps = props;
    banner = props ? mountBanner(bannerHost, props()) : null;
  };
  var say = (node, key) => {
    node.dataset.say = key;
    node.textContent = t(key);
    return node;
  };
  translated(() => {
    status.textContent = statusText();
    filterField.update({ placeholder: t("inspector.filter"), label: t("inspector.filterLabel") });
    tabCounts = "";
    renderCounts();
    if (bannerProps) showBanner(bannerProps);
    for (const node of consoleList.querySelectorAll("[data-say]")) node.textContent = t(node.dataset.say);
    for (const node of consoleList.querySelectorAll("[data-say-label]")) node.setAttribute("aria-label", t(node.dataset.sayLabel));
  });
  var showEmpty = (empty) => {
    emptyHost.hidden = !empty;
    consoleView.hidden = empty || view !== "console";
    networkView.hidden = empty || view !== "network";
  };
  var appendConsole = (row) => {
    const pinned = consoleList.scrollHeight - consoleList.scrollTop - consoleList.clientHeight < 24;
    const item = element("div", "console-row");
    const kind = row.kind ?? "message";
    item.dataset.kind = kind;
    item.dataset.level = row.isError ? "error" : row.level ?? "log";
    const level = element("span", "level");
    if (kind === "message") say(level, LEVELS[row.level] ?? LEVELS.log);
    else {
      level.textContent = kind === "command" ? "\u203A" : "\u2039";
      level.dataset.sayLabel = kind === "command" ? "inspector.command" : row.isError ? "inspector.errorResult" : "inspector.result";
      level.setAttribute("aria-label", t(level.dataset.sayLabel));
    }
    const text = element("pre", "text mono", row.text);
    const meta = element("span", "meta");
    if (row.truncated) meta.append(say(element("span", "tag"), "inspector.truncated"));
    if (row.source) {
      const source = element("span", "", `${lastSegment(row.source)}${Number.isInteger(row.line) ? `:${row.line + 1}` : ""}`);
      source.title = row.source;
      meta.append(source);
    }
    if (row.timestamp) meta.append(element("span", "", formatTime(row.timestamp)));
    item.append(level, text, meta);
    item.dataset.search = `${row.text}
${row.source ?? ""}`.toLowerCase();
    item.hidden = !matches(item);
    consoleList.append(item);
    while (consoleList.childElementCount > MAX_CONSOLE_ROWS) consoleList.firstElementChild.remove();
    if (pinned) consoleList.scrollTop = consoleList.scrollHeight;
  };
  var clearConsole = () => {
    consoleList.replaceChildren();
    consoleCount = 0;
  };
  var statusLabel = (row) => {
    if (row.state === "pending") return t("inspector.pending");
    if (row.state === "failed") return t("inspector.failed");
    return row.status === null ? "" : String(row.status);
  };
  var milliseconds = (duration) => Number.isFinite(duration) ? t("inspector.milliseconds", { ms: Math.round(duration) }) : "";
  var renderNetworkRow = (entry) => {
    const { row } = entry;
    const cells = [
      element("span", "mono", row.method),
      element("span", "status", statusLabel(row)),
      element("span", "mono", row.url),
      element("span", "", row.fromCache ? t("inspector.cached", { type: row.resourceType }) : row.resourceType),
      element("span", "numeric", formatBytes(row.encodedBytes)),
      element("span", "numeric", milliseconds(row.durationMs))
    ];
    cells[1].title = row.failureText ?? row.statusText ?? "";
    cells[2].title = row.url;
    entry.element.replaceChildren(...cells);
    entry.element.dataset.state = row.state;
    entry.element.dataset.search = `${row.method} ${statusLabel(row)} ${row.url}`.toLowerCase();
    entry.element.setAttribute("aria-label", `${row.method} ${row.url} ${statusLabel(row)}`);
    entry.element.hidden = !matches(entry.element);
  };
  var upsertNetwork = (row) => {
    let entry = networkRows.get(row.id);
    if (!entry) {
      const item = element("div", "network-row");
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", "false");
      item.id = `request-${networkRows.size}-${Date.now()}`;
      item.addEventListener("click", () => selectRequest(row.id));
      entry = { row, element: item };
      networkRows.set(row.id, entry);
      networkList.append(item);
      while (networkRows.size > MAX_NETWORK_ROWS) {
        const [oldestId, oldest] = networkRows.entries().next().value;
        oldest.element.remove();
        networkRows.delete(oldestId);
        if (selectedRequest === oldestId) closeDetails();
      }
    }
    entry.row = row;
    renderNetworkRow(entry);
    if (selectedRequest === row.id) renderGeneral(row);
  };
  var clearNetwork = () => {
    for (const entry of networkRows.values()) entry.element.remove();
    networkRows.clear();
    closeDetails();
  };
  var generalSection = element("section");
  var requestHeadersSection = element("section");
  var responseHeadersSection = element("section");
  var bodiesSection = element("section");
  var detailsTitle = element("h2", "mono");
  var closeDetailsButton = element("button", "icon-button", "\u2715");
  closeDetailsButton.type = "button";
  translated(() => {
    closeDetailsButton.title = t("inspector.closeDetails");
    closeDetailsButton.setAttribute("aria-label", closeDetailsButton.title);
  });
  var detailsHead = element("div", "details-head");
  detailsHead.append(detailsTitle, closeDetailsButton);
  details.append(detailsHead, generalSection, requestHeadersSection, responseHeadersSection, bodiesSection);
  var pairs = (entries) => {
    const list = element("dl", "pairs");
    for (const [name, value] of entries) list.append(element("dt", "", name), element("dd", "", value));
    return list;
  };
  var renderGeneral = (row) => {
    detailsTitle.textContent = row.url;
    const unavailable = t("inspector.unavailable");
    generalSection.replaceChildren(element("h3", "", t("inspector.general")), pairs([
      [t("inspector.method"), row.method],
      [t("inspector.url"), row.url],
      [t("inspector.status"), row.status === null ? statusLabel(row) : `${row.status} ${row.statusText}`.trim()],
      [t("inspector.type"), row.resourceType || unavailable],
      [t("inspector.contentType"), row.mimeType || unavailable],
      [t("inspector.state"), t(row.state === "complete" ? "inspector.complete" : row.state === "failed" ? "inspector.failed" : "inspector.pending")],
      [t("inspector.duration"), milliseconds(row.durationMs) || unavailable],
      [t("inspector.transferred"), formatBytes(row.encodedBytes) || unavailable],
      [t("inspector.fromCache"), t(row.fromCache ? "common.yes" : "common.no")],
      ...row.failureText ? [[t("inspector.failure"), row.failureText]] : []
    ]));
  };
  var headerSection = (section, title, headers) => {
    section.replaceChildren(element("h3", "", title), headers.length ? pairs(headers.map(({ name, value }) => [name, value])) : element("p", "note", t("inspector.noHeaders")));
  };
  var renderBodies = (result, loading = false) => {
    const load = element("div");
    bodiesSection.replaceChildren(element("h3", "", t("inspector.bodies")), load);
    mountButton(load, {
      label: t("inspector.loadBodies"),
      size: "sm",
      variant: "outline",
      loading,
      disabled: loading || result?.bodyState === "available",
      onClick: () => loadDetails(selectedRequest, true)
    });
    if (!result) return;
    if (result.bodyState !== "available") {
      bodiesSection.append(element("p", "note", BODY_STATES[result.bodyState] ? t(BODY_STATES[result.bodyState]) : ""));
      return;
    }
    for (const [label, text] of [["inspector.requestBody", result.requestBody], ["inspector.responseBody", result.responseBody]]) {
      bodiesSection.append(element("h3", "", t(label)));
      bodiesSection.append(text === null ? element("p", "note", t("inspector.noBody")) : element("pre", "body-text mono", text));
    }
    if (result.truncated) bodiesSection.append(element("p", "note", t("inspector.previewTruncated")));
  };
  var loadDetails = async (entryId, includeBody) => {
    const token = ++detailsToken;
    if (includeBody) renderBodies(null, true);
    try {
      const result = await call("POST", "/inspector/request", { body: { captureId, entryId, includeBody } });
      if (token !== detailsToken || selectedRequest !== entryId) return;
      headerSection(requestHeadersSection, t("inspector.requestHeaders"), result.requestHeaders);
      headerSection(responseHeadersSection, t("inspector.responseHeaders"), result.responseHeaders);
      renderBodies(result);
    } catch (error) {
      if (token !== detailsToken || selectedRequest !== entryId) return;
      renderBodies(null);
      bodiesSection.append(element("p", "note", REQUEST_ERRORS[error.code] ? t(REQUEST_ERRORS[error.code]) : error.message));
    }
  };
  var selectRequest = (entryId) => {
    const entry = networkRows.get(entryId);
    if (!entry) return;
    if (selectedRequest) networkRows.get(selectedRequest)?.element.setAttribute("aria-selected", "false");
    selectedRequest = entryId;
    entry.element.setAttribute("aria-selected", "true");
    entry.element.scrollIntoView({ block: "nearest" });
    networkList.setAttribute("aria-activedescendant", entry.element.id);
    details.hidden = false;
    networkLayout.classList.add("with-details");
    renderGeneral(entry.row);
    requestHeadersSection.replaceChildren();
    responseHeadersSection.replaceChildren();
    renderBodies(null);
    void loadDetails(entryId, false);
  };
  function closeDetails() {
    if (selectedRequest) networkRows.get(selectedRequest)?.element.setAttribute("aria-selected", "false");
    selectedRequest = null;
    detailsToken += 1;
    details.hidden = true;
    networkLayout.classList.remove("with-details");
    networkList.removeAttribute("aria-activedescendant");
  }
  translated(() => {
    for (const entry of networkRows.values()) renderNetworkRow(entry);
    if (selectedRequest) selectRequest(selectedRequest);
  });
  closeDetailsButton.addEventListener("click", () => {
    closeDetails();
    networkList.focus();
  });
  networkList.addEventListener("keydown", (event) => {
    const visible = [...networkRows.keys()].filter((id) => !networkRows.get(id).element.hidden);
    if (event.key === "Escape") {
      closeDetails();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Enter") return;
    event.preventDefault();
    if (!visible.length) return;
    const index = visible.indexOf(selectedRequest);
    if (event.key === "Enter") {
      selectRequest(visible[Math.max(0, index)]);
      return;
    }
    const next = event.key === "ArrowDown" ? Math.min(visible.length - 1, index + 1) : Math.max(0, index - 1);
    selectRequest(visible[index === -1 ? 0 : next]);
  });
  var resetRows = () => {
    clearConsole();
    clearNetwork();
    droppedConsole = 0;
    droppedNetwork = 0;
    cursor = 0;
    renderCounts();
  };
  var schedule = (delay) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      void tick();
    }, delay);
  };
  var startCapture = async () => {
    if (starting) return;
    starting = true;
    captureId = null;
    resetRows();
    try {
      const started = await call("POST", "/inspector/start", { body: {} });
      captureId = started.captureId;
      showEmpty(false);
      showBanner(null);
      schedule(0);
    } catch (error) {
      if (error.code === "UNAVAILABLE") {
        showEmpty(true);
        setStatus(() => t("inspector.noPage"));
        schedule(RETRY_MS);
      } else if (error.code === "CAPTURE_FAILED") {
        setStatus(() => error.message);
        showBanner(() => ({
          tone: "error",
          title: t("inspector.captureFailed"),
          body: error.message,
          action: { label: t("inspector.tryAgain"), onClick: () => {
            void startCapture();
          } }
        }));
      } else {
        setStatus(() => error.message);
        schedule(RETRY_MS);
      }
    } finally {
      starting = false;
    }
  };
  async function tick() {
    if (document.visibilityState !== "visible" || polling || starting) return;
    if (!captureId) {
      await startCapture();
      return;
    }
    polling = true;
    let next = POLL_MS;
    try {
      const batch = await call("GET", "/inspector/events", { query: { captureId, after: String(cursor) } });
      cursor = batch.cursor;
      droppedConsole = batch.droppedConsole;
      droppedNetwork = batch.droppedNetwork;
      for (const row of batch.console) appendConsole(row);
      consoleCount += batch.console.length;
      for (const row of batch.network) upsertNetwork(row);
      renderCounts();
      tabLabel = batch.tab?.title || batch.tab?.url || "";
      setStatus(() => t("inspector.capturing", { tab: tabLabel || t("inspector.visibleTab") }));
      if (batch.more) next = 0;
    } catch (error) {
      if (error.code === "CAPTURE_GONE") {
        captureId = null;
        statusText = () => t("inspector.capturingNewTab");
        status.textContent = statusText();
        noticeUntil = Date.now() + 2e3;
        next = 0;
      } else if (error.code === "UNAVAILABLE") {
        captureId = null;
        showEmpty(true);
        setStatus(() => t("inspector.noPage"));
        next = RETRY_MS;
      } else {
        setStatus(() => error.message);
        next = RETRY_MS;
      }
    } finally {
      polling = false;
    }
    schedule(next);
  }
  var clearButton = mountButton(clearHost, {
    label: t("inspector.clear"),
    size: "sm",
    variant: "ghost",
    onClick: () => {
      const scope = view;
      if (scope === "console") clearConsole();
      else clearNetwork();
      if (scope === "console") droppedConsole = 0;
      else droppedNetwork = 0;
      renderCounts();
      if (captureId) void call("POST", "/inspector/clear", { body: { captureId, scope } }).catch(() => {
      });
    }
  });
  var recall = (step) => {
    if (!history.length) return;
    historyIndex = Math.min(history.length, Math.max(0, historyIndex + step));
    expressionInput.value = history[historyIndex] ?? "";
    expressionInput.focus();
  };
  var previousButton = mountButton(previousHost, { label: t("inspector.previous"), size: "sm", variant: "ghost", onClick: () => recall(-1) });
  var nextButton = mountButton(nextHost, { label: t("inspector.next"), size: "sm", variant: "ghost", onClick: () => recall(1) });
  var runButton = mountButton(runHost, { label: t("inspector.run"), size: "sm", onClick: () => {
    void run();
  } });
  translated(() => {
    clearButton.update({ label: t("inspector.clear") });
    previousButton.update({ label: t("inspector.previous") });
    nextButton.update({ label: t("inspector.next") });
    runButton.update({ label: t(running ? "inspector.running" : "inspector.run") });
  });
  async function run() {
    const expression = expressionInput.value;
    replError.textContent = "";
    if (running || !expression.trim()) return;
    if (expression.length > MAX_EXPRESSION_CHARS) {
      replError.textContent = t("inspector.tooLong", { max: MAX_EXPRESSION_CHARS });
      return;
    }
    if (!captureId) {
      replError.textContent = t("inspector.notCapturing");
      return;
    }
    running = true;
    runButton.update({ label: t("inspector.running"), loading: true });
    history.push(expression);
    historyIndex = history.length;
    appendConsole({ kind: "command", text: expression });
    try {
      const result = await call("POST", "/inspector/evaluate", { body: { captureId, expression } });
      appendConsole({ kind: "result", text: result.text, isError: result.isError, truncated: result.truncated });
      expressionInput.value = "";
    } catch (error) {
      appendConsole({ kind: "result", isError: true, text: EVALUATION_ERRORS[error.code] ? t(EVALUATION_ERRORS[error.code]) : error.message });
    } finally {
      running = false;
      runButton.update({ label: t("inspector.run"), loading: false });
    }
  }
  expressionInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void run();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") schedule(0);
  });
  window.addEventListener("pagehide", () => {
    if (captureId) void call("POST", "/inspector/stop", { body: { captureId } }).catch(() => {
    });
  });
  var mounted = false;
  host.onReady((context) => {
    applyHostReady(context, document.documentElement);
    if (mounted) return;
    mounted = true;
    renderCounts();
    schedule(0);
  });
})();
