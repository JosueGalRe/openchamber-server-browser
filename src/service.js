import crypto from "node:crypto";
import http from "node:http";
import net from "node:net";
import {
  BROWSER_PROVIDER_ACTION_TIMEOUT_MS,
  BROWSER_PROVIDER_OPEN_TIMEOUT_MS,
  BROWSER_PROVIDER_PATH,
  SURFACE_AGENT_ACTIVE_HEADER,
  SURFACE_CLIPBOARD_PATH,
  SURFACE_CONTROL_PATH,
  SURFACE_FRAME_PATH,
  SURFACE_FRAME_SEQ_HEADER,
  SURFACE_FRAME_WAIT_MS,
  SURFACE_HEIGHT_HEADER,
  SURFACE_INPUT_PATH,
  SURFACE_RESIZE_PATH,
  SURFACE_SEQ_HEADER,
  SURFACE_TITLE_HEADER,
  SURFACE_TITLE_MAX,
  SURFACE_VIEWER_CONTROLS_HEADER,
  SURFACE_VIEWER_HEADER,
  SESSION_EVENTS_PATH,
  SURFACE_WIDTH_HEADER,
  WAITS_CHECK_PATH,
  WAITS_START_PATH,
  readBrowserProviderRequest,
  readSessionEventRequest,
  readSurfaceControlNotice,
  readSurfaceInputBatch,
  readSurfaceResizeRequest,
  readWaitCheckRequest,
  readWaitStartRequest,
} from "@openchamber/sdk";
import { BASIC_AUTH_PATH_PREFIX } from "./basic-auth.js";
import { readMenuTheme } from "./context-menu.js";
import { checkHandbackWait, startHandbackWait } from "./handback-wait.js";
import { pickLocale } from "./shared/i18n.ts";
import { InspectorError } from "./inspector.js";
import { t } from "./messages.ts";
import { PhraseError } from "./phrase.js";
import { createStatusSection } from "./status-section.js";
import { MAX_VIEWPORT_DIMENSION } from "./viewports.js";

const BODY_MAX_BYTES = 17 * 1024 * 1024;

const json = (response, status, body) => {
  const bytes = Buffer.from(JSON.stringify(body));
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": bytes.length,
  });
  response.end(bytes);
};

const text = (response, status, body) => {
  response.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
  response.end(body);
};

const authorized = (request, token) => {
  const header = request.headers.authorization;
  if (typeof header !== "string" || !header.startsWith("Bearer ")) return false;
  const provided = Buffer.from(header.slice(7));
  const expected = Buffer.from(token);
  return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
};

// Typed dock addresses follow the omnibox: bare IPs and localhost are usually
// plain-HTTP dev servers, other hosts default to HTTPS.
const withScheme = (address) => {
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(address)) return address;
  const host = address
    .split(/[/?#]/, 1)[0]
    .replace(/:\d*$/, "")
    .replace(/^\[(.*)\]$/, "$1")
    .toLowerCase();
  return `${host === "localhost" || net.isIP(host) ? "http" : "https"}://${address}`;
};

const readBody = async (request) => {
  const contentLength = Number(request.headers["content-length"] ?? 0);
  if (Number.isFinite(contentLength) && contentLength > BODY_MAX_BYTES)
    throw new Error("Request body is too large");
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > BODY_MAX_BYTES) throw new Error("Request body is too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length).toString("utf8");
};

const queryInteger = (url, name, fallback, maximum) => {
  const raw = url.searchParams.get(name);
  if (raw === null) return fallback;
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value <= maximum ? value : null;
};

// English for the agent; the dock, the inspector and the status section pass their request's locale.
const errorMessage = (error, locale = "en") => {
  if (error instanceof PhraseError) return error.say(locale);
  if (error instanceof DOMException && error.name === "AbortError")
    return t("error.cancelled", {}, locale);
  if (error instanceof DOMException && error.name === "TimeoutError")
    return t("error.timeout", {}, locale);
  if (error instanceof Error && error.message.trim()) return error.message;
  return t("error.unknown", {}, locale);
};

const surfaceTitleHeader = (value) =>
  Array.from(String(value ?? ""), (character) => {
    const codePoint = character.codePointAt(0);
    if (codePoint <= 31 || (codePoint >= 127 && codePoint <= 159)) return " ";
    if (codePoint > 255) return "?";
    return character;
  })
    .join("")
    .trim()
    .slice(0, SURFACE_TITLE_MAX);

const readObjectBody = async (request) => {
  try {
    const parsed = JSON.parse(await readBody(request));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const stringProperty = (value, name) =>
  typeof value?.[name] === "string" && value[name].length > 0 ? value[name] : null;

const generationProperty = (value) =>
  Number.isInteger(value?.generation) && value.generation >= 0 ? value.generation : null;

const viewportDimension = (value) =>
  Number.isInteger(value) && value >= 1 && value <= MAX_VIEWPORT_DIMENSION;

const readViewportRequest = (value) => {
  if (typeof value?.mobile !== "boolean") return null;
  if (value.mode === "auto") return { mode: "auto", mobile: value.mobile };
  if (value.mode !== "fixed" || !viewportDimension(value.width) || !viewportDimension(value.height))
    return null;
  return { mode: "fixed", width: value.width, height: value.height, mobile: value.mobile };
};

const dockErrorStatus = (error) => {
  const message = errorMessage(error);
  if (/surface is idle|browser view changed|answer to its dialog/i.test(message)) return 409;
  if (/no browser scope|no longer exists|no longer open/i.test(message)) return 404;
  return 400;
};

const INSPECTOR_STATUS = Object.freeze({
  UNAVAILABLE: 409,
  AGENT_ACTIVE: 409,
  DIALOG_OPEN: 409,
  INVALID_REQUEST: 400,
  CAPTURE_GONE: 410,
  REQUEST_GONE: 410,
  EVALUATION_FAILED: 422,
  EVALUATION_TIMEOUT: 422,
  REQUEST_FAILED: 502,
  CAPTURE_FAILED: 502,
});

const identityProperty = (value, name) => {
  const found = stringProperty(value, name);
  return found && found.length <= 128 ? found : null;
};

// The host sets these on requests from a window with a live viewer: which
// viewer, whether it holds control, and our number of the frame it last drew.
const viewerOf = (request) => {
  const viewer = request.headers[SURFACE_VIEWER_HEADER];
  return typeof viewer === "string" && viewer.length > 0 && viewer.length <= 128 ? viewer : null;
};

const frameSeqOf = (request) => {
  const value = request.headers[SURFACE_FRAME_SEQ_HEADER];
  return typeof value === "string" && /^\d+$/.test(value) && Number.isSafeInteger(Number(value))
    ? Number(value)
    : null;
};

// A dock request acts for its viewer only while the host says that viewer holds control.
const dockAccess = (request) => ({
  viewer: request.headers[SURFACE_VIEWER_CONTROLS_HEADER] === "1" ? viewerOf(request) : null,
  frameSeq: frameSeqOf(request),
});

// Console, network, and JavaScript for the inspector page. Errors carry a code
// the page can act on, such as CAPTURE_GONE to start a fresh capture.
const handleInspector = async (runtime, operation, request, url) => {
  if (operation === "events") {
    const captureId = url.searchParams.get("captureId");
    const after = queryInteger(url, "after", 0, Number.MAX_SAFE_INTEGER);
    if (request.method !== "GET" || !captureId || captureId.length > 128 || after === null)
      return null;
    return runtime.inspectorEvents(captureId, after);
  }
  if (request.method !== "POST") return null;
  const body = await readObjectBody(request);
  if (operation === "start") return runtime.inspectorStart();
  const captureId = identityProperty(body, "captureId");
  if (!captureId) return null;
  if (operation === "stop") {
    runtime.inspectorStop(captureId);
    return { ok: true };
  }
  if (operation === "clear") {
    if (body.scope !== "console" && body.scope !== "network") return null;
    runtime.inspectorClear(captureId, body.scope);
    return { ok: true };
  }
  if (operation === "evaluate") {
    if (typeof body.expression !== "string") return null;
    return runtime.inspectorEvaluate(captureId, body.expression);
  }
  const entryId = identityProperty(body, "entryId");
  if (!entryId || typeof body.includeBody !== "boolean") return null;
  return runtime.inspectorRequest(captureId, entryId, body.includeBody);
};

// profiles, with projectProfiles on, gives Work Status each project's kept
// profile, and stops each project's Chrome when the service stops.
export const createService = ({ runtime, token, port = 0, profiles = null, basicAuth = null }) => {
  if (!runtime?.perform || !runtime?.close)
    throw new Error("createService requires a browser runtime");
  if (typeof token !== "string" || token.length === 0)
    throw new Error("createService requires a bearer token");
  if (!Number.isInteger(port) || port < 0 || port > 65_535)
    throw new Error("Service port must be from 0 to 65535");
  const activeRequests = new Set();
  const status = createStatusSection({ runtime, profiles });
  let listening = false;
  let closePromise = null;

  const handle = async (request, response, signal) => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    // The one route without the bearer: the basic-auth command that secret.run
    // starts has only the one-time address. A page cannot call it, since a
    // browser always sends Origin on a POST.
    if (
      basicAuth &&
      request.method === "POST" &&
      url.pathname.startsWith(BASIC_AUTH_PATH_PREFIX) &&
      request.headers.origin === undefined
    ) {
      const id = url.pathname.slice(BASIC_AUTH_PATH_PREFIX.length);
      const small = Number(request.headers["content-length"]) <= 8_192;
      const origin =
        small && /^[\w-]{43}$/.test(id)
          ? basicAuth.accept(id, await readObjectBody(request))
          : null;
      return origin
        ? json(response, 200, { ok: true, origin })
        : text(response, 404, "Not found\n");
    }
    if (!authorized(request, token)) return text(response, 401, "Unauthorized\n");
    const locale = pickLocale(url.searchParams.get("locale"));

    if (request.method === "GET" && url.pathname === "/health")
      return json(response, 200, { ok: true });

    if (request.method === "POST" && url.pathname === BROWSER_PROVIDER_PATH) {
      const parsed = readBrowserProviderRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid browser provider request\n");
      try {
        // The host replaces a service that misses its deadline, and every chat's
        // browser goes with it, so an action gives up shortly before.
        const deadline = AbortSignal.timeout(
          (parsed.action === "browser.open"
            ? BROWSER_PROVIDER_OPEN_TIMEOUT_MS
            : BROWSER_PROVIDER_ACTION_TIMEOUT_MS) - 2_000,
        );
        const data = await runtime.perform(
          parsed.action,
          parsed.parameters,
          AbortSignal.any([signal, deadline]),
          parsed.context,
        );
        return json(response, 200, { ok: true, data });
      } catch (error) {
        return json(response, 200, { ok: false, error: errorMessage(error) });
      }
    }
    // An archived or deleted chat no longer needs its browser. Answered at once:
    // OpenChamber sends one event at a time and Chrome takes a moment to stop.
    if (request.method === "POST" && url.pathname === SESSION_EVENTS_PATH) {
      const parsed = readSessionEventRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid session event\n");
      const { type, session } = parsed.event;
      if (type === "session-archived" || type === "session-deleted") {
        for (const scope of runtime
          .state()
          .scopes.filter((candidate) => candidate.sessionId === session.id)) {
          void runtime.closeScope(scope.id).catch(() => {});
        }
      }
      return json(response, 200, { ok: true });
    }
    if (request.method === "POST" && url.pathname === WAITS_START_PATH) {
      const parsed = readWaitStartRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid wait start request\n");
      return json(response, 200, startHandbackWait(runtime, parsed.wait));
    }
    if (request.method === "POST" && url.pathname === WAITS_CHECK_PATH) {
      const parsed = readWaitCheckRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid wait check request\n");
      return json(response, 200, {
        results: parsed.waits.map((wait) => checkHandbackWait(runtime, wait)),
      });
    }
    // The Work Status section. The host shows `message` when an action fails.
    if (url.pathname === "/status" && request.method === "GET") {
      return json(
        response,
        200,
        await status.view(url.searchParams.get("directory") || null, locale),
      );
    }
    if (url.pathname === "/status" && request.method === "POST") {
      const id = stringProperty(await readObjectBody(request), "id");
      if (!id) return json(response, 400, { message: "The section sent no control id" });
      try {
        await status.act(id);
        return json(response, 200, { ok: true });
      } catch (error) {
        return json(response, 404, { message: errorMessage(error, locale).slice(0, 300) });
      }
    }

    const access = dockAccess(request);

    if (request.method === "GET" && url.pathname === "/browser/state") {
      return json(
        response,
        200,
        runtime.state(access, { problems: url.searchParams.get("problems") === "1", locale }),
      );
    }

    if (request.method === "POST" && url.pathname === "/browser/scope") {
      const body = await readObjectBody(request);
      const directory = stringProperty(body, "directory");
      const sessionId = stringProperty(body, "sessionId");
      const generation = generationProperty(body);
      if (
        !directory ||
        directory.length > 4096 ||
        !sessionId ||
        sessionId.length > 256 ||
        generation === null
      ) {
        return text(response, 400, "directory, sessionId, and generation are required\n");
      }
      try {
        await runtime.openScope({ directory, sessionId }, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    if (request.method === "POST" && url.pathname === "/browser/select") {
      const body = await readObjectBody(request);
      const id = stringProperty(body, "scopeId");
      const generation = generationProperty(body);
      if (!id || generation === null)
        return text(response, 400, "scopeId and generation are required\n");
      try {
        await runtime.selectScope(id, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    if (request.method === "POST" && url.pathname === "/browser/navigate") {
      const body = await readObjectBody(request);
      const target = stringProperty(body, "url");
      const generation = generationProperty(body);
      if (!target || generation === null)
        return text(response, 400, "url and generation are required\n");
      try {
        await runtime.navigate(withScheme(target), generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    const historyCommands = [
      "/browser/back",
      "/browser/forward",
      "/browser/reload",
      "/browser/stop",
    ];
    if (request.method === "POST" && historyCommands.includes(url.pathname)) {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      if (generation === null) return text(response, 400, "generation is required\n");
      try {
        if (url.pathname === "/browser/back") await runtime.back(generation, access);
        else if (url.pathname === "/browser/forward") await runtime.forward(generation, access);
        else if (url.pathname === "/browser/stop") await runtime.stop(generation, access);
        else await runtime.reload(generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    const tabOperation =
      request.method === "POST"
        ? /^\/browser\/tabs\/(new|select|close)$/.exec(url.pathname)?.[1]
        : null;
    if (tabOperation) {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      const tabId = stringProperty(body, "tabId");
      if (generation === null || (tabOperation !== "new" && !tabId)) {
        return text(response, 400, "generation is required, and tabId to select or close a tab\n");
      }
      try {
        if (tabOperation === "new") await runtime.newTab(generation, access);
        else if (tabOperation === "select") await runtime.selectTab(tabId, generation, access);
        else await runtime.closeTab(tabId, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    if (request.method === "POST" && url.pathname === "/browser/viewer") {
      const body = await readObjectBody(request);
      const ratio = body?.devicePixelRatio;
      const theme = body?.theme === undefined ? undefined : readMenuTheme(body.theme);
      const validRatio =
        typeof ratio === "number" && Number.isFinite(ratio) && ratio >= 0.25 && ratio <= 8;
      if (
        (ratio !== undefined && !validRatio) ||
        theme === null ||
        (ratio === undefined && theme === undefined)
      ) {
        return text(response, 400, "Send devicePixelRatio from 0.25 to 8, a host theme, or both\n");
      }
      if (theme) runtime.setViewerTheme({ ...theme, locale });
      if (validRatio) await runtime.setDevicePixelRatio(ratio);
      return json(response, 200, runtime.state());
    }

    if (request.method === "POST" && url.pathname === "/browser/viewport") {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      const viewport = readViewportRequest(body);
      if (generation === null || !viewport) {
        return text(
          response,
          400,
          `generation, mode, and mobile are required, and a fixed size needs width and height from 1 to ${MAX_VIEWPORT_DIMENSION}\n`,
        );
      }
      try {
        await runtime.setViewport(viewport, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    if (request.method === "POST" && url.pathname === "/browser/type") {
      const body = await readBody(request);
      const parsed = readSurfaceInputBatch(body);
      const generation = parsed ? generationProperty(JSON.parse(body)) : null;
      // Text and keys only: the dock's field has no position on the picture.
      if (
        !parsed?.events.length ||
        generation === null ||
        parsed.events.some((event) => event.type !== "text" && event.type !== "key")
      ) {
        return text(response, 400, "generation and a batch of text and key events are required\n");
      }
      try {
        await runtime.typeText(parsed.events, generation, access);
        response.writeHead(204);
        return response.end();
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    if (request.method === "POST" && url.pathname === "/browser/devtools") {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      if (typeof body?.open !== "boolean" || generation === null)
        return text(response, 400, "open and generation are required\n");
      try {
        await runtime.setDevTools(body.open, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    if (request.method === "POST" && url.pathname === "/browser/dialog") {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      const answer = body?.text === undefined || typeof body.text === "string" ? body?.text : null;
      if (typeof body?.accept !== "boolean" || generation === null || answer === null) {
        return text(response, 400, "accept and generation are required, and text is a string\n");
      }
      try {
        await runtime.answerDialog(body.accept, answer, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    if (request.method === "POST" && url.pathname === "/browser/select-compatibility") {
      const body = await readObjectBody(request);
      const generation = generationProperty(body);
      const enabled = body?.enabled === true || body?.enabled === false ? body.enabled : null;
      if (enabled === null || generation === null) {
        return text(response, 400, "enabled and generation are required\n");
      }
      try {
        await runtime.setNativeSelectCompatibility(enabled, generation, access);
        return json(response, 200, runtime.state(access, { locale }));
      } catch (error) {
        return json(response, dockErrorStatus(error), {
          ok: false,
          error: errorMessage(error, locale),
        });
      }
    }

    const inspectorOperation = /^\/inspector\/(start|events|clear|stop|evaluate|request)$/.exec(
      url.pathname,
    )?.[1];
    if (inspectorOperation) {
      try {
        const result = await handleInspector(runtime, inspectorOperation, request, url);
        if (result === null)
          return json(response, 400, {
            ok: false,
            code: "INVALID_REQUEST",
            error: new InspectorError("INVALID_REQUEST").say(locale),
          });
        return json(response, 200, result);
      } catch (error) {
        if (!(error instanceof InspectorError)) throw error;
        return json(response, INSPECTOR_STATUS[error.code] ?? 400, {
          ok: false,
          code: error.code,
          error: error.say(locale),
        });
      }
    }

    if (request.method === "GET" && url.pathname === SURFACE_FRAME_PATH) {
      const after = queryInteger(url, "after", 0, Number.MAX_SAFE_INTEGER);
      const wait = queryInteger(url, "wait", 0, SURFACE_FRAME_WAIT_MS);
      if (after === null || wait === null) return text(response, 400, "Invalid frame query\n");
      const frame = await runtime.surfaceFrame({ after, wait, signal });
      if (!frame) {
        response.writeHead(204);
        return response.end();
      }
      const headers = {
        "content-type": frame.mime,
        "content-length": frame.bytes.length,
        [SURFACE_SEQ_HEADER]: String(frame.sequence),
        [SURFACE_WIDTH_HEADER]: String(frame.width),
        [SURFACE_HEIGHT_HEADER]: String(frame.height),
      };
      const title = surfaceTitleHeader(frame.title);
      if (title) headers[SURFACE_TITLE_HEADER] = title;
      if (runtime.agentActive) headers[SURFACE_AGENT_ACTIVE_HEADER] = "1";
      response.writeHead(200, headers);
      return response.end(frame.bytes);
    }

    if (request.method === "POST" && url.pathname === SURFACE_INPUT_PATH) {
      const parsed = readSurfaceInputBatch(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid surface input batch\n");
      try {
        await runtime.surfaceInput(parsed.events, {
          viewer: viewerOf(request),
          frameSeq: access.frameSeq,
        });
      } catch (error) {
        // Made on a picture of an earlier view; the host tells the viewer it was not applied.
        if (!/browser view changed/i.test(errorMessage(error))) throw error;
        response.writeHead(409);
        return response.end();
      }
      response.writeHead(204);
      return response.end();
    }

    if (request.method === "POST" && url.pathname === SURFACE_CONTROL_PATH) {
      const parsed = readSurfaceControlNotice(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid surface control notice\n");
      await runtime.surfaceControl(parsed.controller, parsed.viewer ?? null);
      response.writeHead(204);
      return response.end();
    }

    if (request.method === "POST" && url.pathname === SURFACE_RESIZE_PATH) {
      const parsed = readSurfaceResizeRequest(await readBody(request));
      if (!parsed) return text(response, 400, "Invalid surface resize request\n");
      return json(response, 200, await runtime.surfaceResize(parsed));
    }

    if (request.method === "GET" && url.pathname === SURFACE_CLIPBOARD_PATH) {
      const copied = await runtime.surfaceClipboard();
      // An answer is written to the viewer's clipboard; nothing copied must not clear it.
      if (!copied) {
        response.writeHead(204);
        return response.end();
      }
      return json(response, 200, { text: copied });
    }
    return text(response, 404, "Not found\n");
  };

  const server = http.createServer((request, response) => {
    const controller = new AbortController();
    activeRequests.add(controller);
    request.once("aborted", () =>
      controller.abort(new DOMException("Request aborted", "AbortError")),
    );
    response.once("close", () => {
      activeRequests.delete(controller);
      if (!response.writableEnded)
        controller.abort(new DOMException("Client disconnected", "AbortError"));
    });
    void handle(request, response, controller.signal).catch((error) => {
      activeRequests.delete(controller);
      if (!response.headersSent) json(response, 500, { ok: false, error: errorMessage(error) });
      else response.destroy();
    });
  });

  return {
    async listen() {
      if (listening) return this.address;
      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", resolve);
      });
      listening = true;
      return this.address;
    },
    get address() {
      const value = server.address();
      return value && typeof value === "object" ? { host: "127.0.0.1", port: value.port } : null;
    },
    close() {
      if (closePromise) return closePromise;
      closePromise = (async () => {
        for (const controller of activeRequests) {
          controller.abort(new DOMException("Service stopped", "AbortError"));
        }
        // Each project's Chrome stops first, as each chat's own Chrome does, so
        // it writes its cookies before the host's five-second kill.
        await profiles?.close();
        await runtime.close();
        if (listening) {
          const closed = new Promise((resolve) => server.close(resolve));
          server.closeAllConnections?.();
          await closed;
        }
        listening = false;
      })();
      return closePromise;
    },
  };
};
