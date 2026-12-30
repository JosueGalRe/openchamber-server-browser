import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { domainToASCII, fileURLToPath } from "node:url";
import crypto from "node:crypto";
import { execFile, spawn } from "node:child_process";
import os from "node:os";
import { promisify } from "node:util";
import net from "node:net";
import dns from "node:dns";
import http from "node:http";
import fs$1 from "node:fs/promises";
// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esmMin = (fn, res, err) => () => {
	if (err) throw err[0];
	try {
		return fn && (res = fn(fn = 0)), res;
	} catch (e) {
		throw err = [e], e;
	}
};
var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return flags & 2 ? target : Object.preventExtensions(target);
};
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") {
		for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
			desc = __getOwnPropDesc(from, key);
			__defProp(to, key, {
				get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
				enumerable: !desc || desc.enumerable
			});
		}
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
var __toCommonJS = (mod) => __hasOwnProp.call(mod, "module.exports") ? mod["module.exports"] : __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __requireESM = /* @__PURE__ */ (() => {
	var cache = /* @__PURE__ */ new WeakMap();
	return (mod) => {
		var value = cache.get(mod);
		if (value) return value;
		value = __toCommonJS(mod);
		cache.set(mod, value);
		return value;
	};
})();
var __require = /* #__PURE__ */ (() => createRequire(import.meta.url))();
// node_modules/.pnpm/@openchamber+sdk@2.9.2-canary.20261209.52/node_modules/@openchamber/sdk/dist/scrollbar-style.js
function installGuestScrollbarActivity(doc) {
	const root = doc.documentElement;
	if (root.hasAttribute("data-oc-scrollbar-activity")) return;
	root.setAttribute("data-oc-scrollbar-activity", "");
	const timers = /* @__PURE__ */ new WeakMap();
	doc.addEventListener("scroll", (event) => {
		const target = event.target === doc ? root : event.target;
		if (!(target instanceof Element)) return;
		if (!target.hasAttribute("data-oc-scrolling")) target.setAttribute("data-oc-scrolling", "");
		const pending = timers.get(target);
		if (pending !== void 0) clearTimeout(pending);
		timers.set(target, setTimeout(() => {
			timers.delete(target);
			target.removeAttribute("data-oc-scrolling");
		}, 1e3));
	}, {
		capture: true,
		passive: true
	});
}
`${installGuestScrollbarActivity.toString()}`;
var EVENT_TYPES = /* @__PURE__ */ new Set([
	"turn-finished",
	"turn-failed",
	"permission-asked",
	"question-asked",
	"turn-started",
	"session-created",
	"session-archived",
	"session-deleted"
]);
var isGuestSessionEventType = (value) => EVENT_TYPES.has(value);
var readSessionEventRequest = (body) => {
	let wire;
	try {
		const parsed = JSON.parse(body);
		if (Object(parsed) !== parsed || parsed === null) return null;
		wire = parsed;
	} catch {
		return null;
	}
	const { v, requestId, event, content } = wire;
	if (v !== 1) return null;
	if (String(requestId) !== requestId || requestId.length === 0) return null;
	if (Object(event) !== event || event === void 0) return null;
	const { id, type, at, session, project, linked, permission, question } = event;
	if (String(id) !== id || id.length === 0) return null;
	if (String(type) !== type || !isGuestSessionEventType(type)) return null;
	if (!Number.isFinite(at)) return null;
	if (Object(session) !== session || session === void 0) return null;
	const sessionId = session.id;
	if (String(sessionId) !== sessionId || sessionId.length === 0) return null;
	const parentId = session.parentId;
	if (parentId !== null && (String(parentId) !== parentId || parentId.length === 0)) return null;
	if (Object(project) !== project || project === void 0) return null;
	const directory = project.directory;
	if (directory !== null && (String(directory) !== directory || directory.length === 0)) return null;
	if (!Array.isArray(linked)) return null;
	const request = {
		v: 1,
		requestId,
		event: {
			id,
			type,
			at: Number(at),
			session: {
				id: sessionId,
				parentId
			},
			project: { directory },
			linked
		}
	};
	if (permission !== void 0) {
		if (Object(permission) !== permission) return null;
		const permissionRequestId = permission.requestId;
		if (String(permissionRequestId) !== permissionRequestId || permissionRequestId.length === 0) return null;
		request.event.permission = { requestId: permissionRequestId };
	}
	if (question !== void 0) {
		if (Object(question) !== question) return null;
		const { kind, id: questionId } = question;
		if (kind !== "form" && kind !== "page") return null;
		if (String(questionId) !== questionId || questionId.length === 0) return null;
		request.event.question = {
			kind,
			id: questionId
		};
	}
	if (content !== void 0) {
		if (Object(content) !== content || content.type !== type) return null;
		request.content = content;
	}
	return request;
};
// node_modules/.pnpm/@openchamber+sdk@2.9.2-canary.20261209.52/node_modules/@openchamber/sdk/dist/service-host.js
var SERVICE_HOST_PATH = "/service/call";
var OPENCHAMBER_HOST_CALLBACK_URL_ENV = "OPENCHAMBER_HOST_CALLBACK_URL";
var SERVICE_HOST_TIMEOUT_MS = 3e4;
var ServiceHostError = class extends Error {
	code;
	status;
	constructor(message, code, status) {
		super(message);
		this.name = "ServiceHostError";
		this.code = code;
		this.status = status;
	}
};
var createServiceHost = ({ env }) => {
	const call = async (method, input) => {
		const base = env[OPENCHAMBER_HOST_CALLBACK_URL_ENV];
		const token = env.OPENCHAMBER_SERVICE_TOKEN;
		if (!base || !token) throw new ServiceHostError("This service was not started by OpenChamber.", "HOST_UNAVAILABLE", 0);
		let response;
		try {
			response = await fetch(`${base.replace(/\/+$/, "")}${SERVICE_HOST_PATH}`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${token}`,
					"Content-Type": "application/json"
				},
				body: JSON.stringify({
					method,
					input
				}),
				signal: AbortSignal.timeout(SERVICE_HOST_TIMEOUT_MS)
			});
		} catch {
			throw new ServiceHostError("OpenChamber did not answer.", "HOST_UNAVAILABLE", 0);
		}
		const body = await response.json().catch(() => null);
		if (response.ok && body?.result !== void 0) return body.result;
		throw new ServiceHostError(body?.error?.message ?? `OpenChamber answered HTTP ${response.status}.`, body?.error?.code ?? "HOST_UNAVAILABLE", response.status);
	};
	return {
		sessions: {
			start: (input) => call("sessions.start", input),
			send: (sessionId, prompt) => call("sessions.send", {
				sessionId,
				prompt
			}),
			retry: (sessionId) => call("sessions.retry", { sessionId }),
			status: (sessionId) => call("sessions.status", { sessionId }),
			lastReply: (sessionId) => call("sessions.lastReply", { sessionId }),
			stop: (sessionId) => call("sessions.stop", { sessionId }),
			answerPermission: (sessionId, requestId, answer) => call("sessions.answerPermission", {
				sessionId,
				requestId,
				...answer
			}),
			answerForm: (sessionId, formId, values, message) => call("sessions.answerForm", {
				sessionId,
				formId,
				values,
				...message === void 0 ? {} : { message }
			})
		},
		setInstructions: (directory, text) => call("instructions.set", {
			directory,
			text
		}),
		emit: (topic, data) => call("panels.emit", {
			topic,
			data
		}),
		readSettings: () => call("settings.read", {}).then(({ settings }) => settings),
		needsConfiguration: (message) => call("status.set", { needsConfiguration: message }),
		setMark: (target, mark) => call("marks.set", {
			target,
			mark
		}),
		providerAccounts: {
			list: () => call("providerAccounts.list", {}).then(({ providers }) => providers),
			activate: (input) => call("providerAccounts.activate", input)
		}
	};
};
var parseBody = (body) => {
	try {
		const parsed = JSON.parse(body);
		return Object(parsed) === parsed && parsed !== null && !Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
};
var argsOf = (wire) => {
	if (Object(wire) !== wire || wire === void 0 || Array.isArray(wire)) return null;
	const args = {};
	for (const [name, entry] of Object.entries(wire)) {
		if (String(entry) !== entry && !Number.isFinite(entry) && entry !== true && entry !== false) return null;
		args[name] = entry;
	}
	return args;
};
var readWaitStartRequest = (body) => {
	const wire = parseBody(body);
	if (!wire || wire.v !== 1) return null;
	const { requestId, wait } = wire;
	if (String(requestId) !== requestId || requestId.length === 0) return null;
	if (Object(wait) !== wait || wait === void 0) return null;
	const { id, type, session } = wait;
	if (String(id) !== id || id.length === 0 || String(type) !== type || type.length === 0) return null;
	const args = argsOf(wait.args);
	if (!args) return null;
	if (Object(session) !== session || session === void 0) return null;
	const sessionId = session.id;
	if (String(sessionId) !== sessionId || sessionId.length === 0) return null;
	const directory = session.directory;
	if (directory !== null && (String(directory) !== directory || directory.length === 0)) return null;
	return {
		v: 1,
		requestId,
		wait: {
			id,
			type,
			args,
			session: {
				id: sessionId,
				directory
			}
		}
	};
};
var readWaitCheckRequest = (body) => {
	const wire = parseBody(body);
	if (!wire || wire.v !== 1) return null;
	const { requestId } = wire;
	if (String(requestId) !== requestId || requestId.length === 0 || !Array.isArray(wire.waits)) return null;
	const waits = [];
	for (const entry of wire.waits) {
		if (Object(entry) !== entry || entry.state === void 0) return null;
		const { id, type, state } = entry;
		if (String(id) !== id || id.length === 0 || String(type) !== type || type.length === 0) return null;
		const args = argsOf(entry.args);
		if (!args) return null;
		waits.push({
			id,
			type,
			args,
			state
		});
	}
	return {
		v: 1,
		requestId,
		waits
	};
};
// node_modules/.pnpm/@openchamber+sdk@2.9.2-canary.20261209.52/node_modules/@openchamber/sdk/dist/contract.js
var GUEST_FILE_STAT_KINDS = [
	"file",
	"directory",
	"other",
	"missing"
];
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
var SERVICE_STATUS_VALUES = [
	"stopped",
	"starting",
	"ready",
	"failed"
];
new Set(HOST_REQUEST_ERROR_CODES);
new Set(SERVICE_STATUS_VALUES);
new Set(GUEST_FILE_STAT_KINDS);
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
var BROWSER_PROVIDER_OPEN_TIMEOUT_MS = 45e3;
var BROWSER_PROVIDER_ACTION_TIMEOUT_MS = 2e4;
var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
var isBrowserControlAction = (value) => CONTROL_ACTIONS.has(value);
var readContext = (wire) => {
	const directory = wire?.directory;
	const sessionId = wire?.sessionId;
	return {
		directory: String(directory) === directory && directory.length > 0 ? directory : null,
		sessionId: String(sessionId) === sessionId && sessionId.length > 0 ? sessionId : null
	};
};
var readBrowserProviderRequest = (body) => {
	let wire;
	try {
		const parsed = JSON.parse(body);
		if (Object(parsed) !== parsed || parsed === null) return null;
		wire = parsed;
	} catch {
		return null;
	}
	const { requestId, action, parameters, context } = wire;
	if (String(requestId) !== requestId || requestId.length === 0) return null;
	if (String(action) !== action || !isBrowserControlAction(action)) return null;
	if (Object(parameters) !== parameters) return null;
	return {
		requestId,
		action,
		parameters,
		context: readContext(context)
	};
};
var OPENCHAMBER_SERVICE_DATA_DIR = "OPENCHAMBER_SERVICE_DATA_DIR";
var SURFACE_SEQ_HEADER = "x-surface-seq";
var SURFACE_WIDTH_HEADER = "x-surface-width";
var SURFACE_HEIGHT_HEADER = "x-surface-height";
var SURFACE_TITLE_HEADER = "x-surface-title";
var SURFACE_AGENT_ACTIVE_HEADER = "x-surface-agent-active";
var SURFACE_VIEWER_HEADER = "x-surface-viewer";
var SURFACE_FRAME_SEQ_HEADER = "x-surface-frame-seq";
var SURFACE_FRAME_WAIT_MS = 25e3;
var SURFACE_TEXT_MAX = 64e3;
var SURFACE_CONTROLLERS = [
	"none",
	"agent",
	"user"
];
var isFiniteNumber = (value) => Number(value) === value && Number.isFinite(value);
var isBool = (value) => value === true || value === false;
var isText = (value) => String(value) === value;
var readModifiers = (value) => {
	if (Object(value) !== value || value === null) return null;
	const wire = value;
	if (!isBool(wire.alt) || !isBool(wire.ctrl) || !isBool(wire.meta) || !isBool(wire.shift)) return null;
	return {
		alt: wire.alt,
		ctrl: wire.ctrl,
		meta: wire.meta,
		shift: wire.shift
	};
};
var readEvent = (value) => {
	if (value.type === "text") {
		if (!isText(value.text) || value.text.length > 64e3) return null;
		return {
			type: "text",
			text: value.text
		};
	}
	const modifiers = readModifiers(value.modifiers);
	if (!modifiers) return null;
	if (value.type === "pointer") {
		if (value.action !== "down" && value.action !== "up" && value.action !== "move") return null;
		if (!isFiniteNumber(value.x) || !isFiniteNumber(value.y) || !isFiniteNumber(value.button) || !isFiniteNumber(value.buttons)) return null;
		return {
			type: "pointer",
			action: value.action,
			x: value.x,
			y: value.y,
			button: value.button,
			buttons: value.buttons,
			modifiers
		};
	}
	if (value.type === "wheel") {
		if (!isFiniteNumber(value.x) || !isFiniteNumber(value.y) || !isFiniteNumber(value.deltaX) || !isFiniteNumber(value.deltaY)) return null;
		return {
			type: "wheel",
			x: value.x,
			y: value.y,
			deltaX: value.deltaX,
			deltaY: value.deltaY,
			modifiers
		};
	}
	if (value.type === "key") {
		if (value.action !== "down" && value.action !== "up") return null;
		if (!isText(value.key) || !isText(value.code) || value.key.length > 64 || value.code.length > 64) return null;
		if (value.keyCode === void 0) return {
			type: "key",
			action: value.action,
			key: value.key,
			code: value.code,
			modifiers
		};
		if (!isFiniteNumber(value.keyCode) || !Number.isInteger(value.keyCode) || value.keyCode < 0 || value.keyCode > 255) return null;
		return {
			type: "key",
			action: value.action,
			key: value.key,
			code: value.code,
			keyCode: value.keyCode,
			modifiers
		};
	}
	return null;
};
var readSurfaceInputBatch = (body) => {
	let parsed;
	try {
		parsed = JSON.parse(body);
	} catch {
		return null;
	}
	if (Object(parsed) !== parsed || parsed === null || !Array.isArray(parsed.events)) return null;
	if (parsed.events.length > 256) return null;
	const events = [];
	for (const item of parsed.events) {
		if (Object(item) !== item || item === null) return null;
		const event = readEvent(item);
		if (!event) return null;
		events.push(event);
	}
	return { events };
};
var CONTROLLERS = new Set(SURFACE_CONTROLLERS);
var readSurfaceControlNotice = (body) => {
	let parsed;
	try {
		parsed = JSON.parse(body);
	} catch {
		return null;
	}
	if (Object(parsed) !== parsed || parsed === null) return null;
	const { controller, viewer } = parsed;
	if (!isText(controller) || !CONTROLLERS.has(controller)) return null;
	const notice = { controller };
	if (controller === "user" && isText(viewer) && viewer.length > 0) notice.viewer = viewer;
	return notice;
};
var readSurfaceResizeRequest = (body) => {
	let parsed;
	try {
		parsed = JSON.parse(body);
	} catch {
		return null;
	}
	if (Object(parsed) !== parsed || parsed === null) return null;
	const { width, height } = parsed;
	if (!isFiniteNumber(width) || !isFiniteNumber(height)) return null;
	if (width < 1 || height < 1 || width > 16384 || height > 16384) return null;
	return {
		width: Math.round(width),
		height: Math.round(height)
	};
};
// src/basic-auth.js
var BASIC_AUTH_PATH_PREFIX = "/basic-auth/";
var CHALLENGE_TTL_MS = 9e5;
var MAX_CHALLENGES = 32;
var FIELD_MAX = 1024;
var HTTP_PROTOCOLS$1 = /* @__PURE__ */ new Set(["http:", "https:"]);
var parseBasicAuthEntry = (value, index) => {
	const label = `config.basicAuth[${index}]`;
	if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object with origin, username and passwordFile`);
	let url;
	try {
		url = new URL(value.origin);
	} catch {
		throw new Error(`${label}.origin is not a valid URL origin`);
	}
	if (!HTTP_PROTOCOLS$1.has(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error(`${label}.origin must be an http(s) origin without credentials, path, query, or hash`);
	if (typeof value.username !== "string" || value.username.length === 0 || value.username.length > FIELD_MAX) throw new Error(`${label}.username must be a non-empty string`);
	if (typeof value.passwordFile !== "string" || !path.isAbsolute(value.passwordFile)) throw new Error(`${label}.passwordFile must be an absolute path`);
	return Object.freeze({
		origin: url.origin,
		username: value.username,
		passwordFile: value.passwordFile
	});
};
var originOf$1 = (value) => {
	try {
		const url = new URL(value);
		return HTTP_PROTOCOLS$1.has(url.protocol) ? url.origin : null;
	} catch {
		return null;
	}
};
var basicAuthEnv = (origin) => {
	const hash = crypto.createHash("sha256").update(origin).digest("hex").slice(0, 32).toUpperCase();
	return {
		username: `SERVER_BROWSER_USERNAME_${hash}`,
		password: `SERVER_BROWSER_PASSWORD_${hash}`
	};
};
var readPasswordFile = (file) => {
	try {
		return fs.readFileSync(file, "utf8").replace(/\r?\n$/, "");
	} catch {
		return null;
	}
};
var createBasicAuthStore = ({ entries = [], handover = false, now = () => Date.now() } = {}) => {
	const challenges = /* @__PURE__ */ new Map();
	let intakeBase = null;
	const prune = () => {
		const time = now();
		for (const [id, challenge] of challenges) if (challenge.expires <= time) challenges.delete(id);
	};
	const intakeUrl = (id) => `${intakeBase}${BASIC_AUTH_PATH_PREFIX}${id}`;
	const scope = () => {
		const given = /* @__PURE__ */ new Map();
		let closed = false;
		const owner = {
			given,
			get closed() {
				return closed;
			}
		};
		return {
			lookup(origin) {
				const key = originOf$1(origin);
				if (!key) return null;
				const handed = given.get(key);
				if (handed) return {
					...handed,
					from: "user"
				};
				const entry = entries.find((candidate) => candidate.origin === key);
				if (!entry) return null;
				const password = readPasswordFile(entry.passwordFile);
				return password === null ? null : {
					username: entry.username,
					password,
					from: "config"
				};
			},
			reject(origin) {
				const key = originOf$1(origin);
				if (key) given.delete(key);
			},
			challenge(origin) {
				const key = originOf$1(origin);
				if (!handover || closed || !key || !intakeBase) return null;
				prune();
				for (const [id, challenge] of challenges) if (challenge.owner === owner && challenge.origin === key) return {
					id,
					url: intakeUrl(id),
					origin: key
				};
				const own = [...challenges].filter(([, challenge]) => challenge.owner === owner);
				if (own.length >= MAX_CHALLENGES) challenges.delete(own[0][0]);
				const id = crypto.randomBytes(32).toString("base64url");
				challenges.set(id, {
					origin: key,
					owner,
					expires: now() + CHALLENGE_TTL_MS
				});
				return {
					id,
					url: intakeUrl(id),
					origin: key
				};
			},
			close() {
				closed = true;
				given.clear();
				for (const [id, challenge] of challenges) if (challenge.owner === owner) challenges.delete(id);
			}
		};
	};
	return {
		enabled: handover || entries.length > 0,
		setIntakeBase(base) {
			intakeBase = base;
		},
		scope,
		accept(id, body) {
			prune();
			const challenge = challenges.get(id);
			if (!challenge || challenge.owner.closed) return null;
			const { origin, username, password } = body ?? {};
			if (origin !== challenge.origin) return null;
			if (typeof username !== "string" || typeof password !== "string") return null;
			if (username.length === 0 || username.length > FIELD_MAX || password.length > FIELD_MAX) return null;
			challenges.delete(id);
			challenge.owner.given.set(challenge.origin, {
				username,
				password
			});
			return challenge.origin;
		}
	};
};
var authNoticeText = ({ origin, intakeUrl, nodePath, entryPath, rejected }) => {
	const first = rejected ? `${origin} refused the username and password the browser had.` : `${origin} asks for a username and password (HTTP authentication), and the browser has none for it.`;
	if (!intakeUrl) return `${first} Add it to basicAuth in the extension's config.json.`;
	const names = basicAuthEnv(origin);
	return `${first} ${rejected ? "First call openchamber_secret with action secret.forget, so the card asks the user again instead of reusing what this chat remembered; if the card offers saved fields, tell the user the site refused them. " : ""}Ask the user for them with the openchamber_secret tool, action secret.run: program ${JSON.stringify(nodePath)}, args ${JSON.stringify([
		entryPath,
		"basic-auth",
		origin,
		intakeUrl
	])}, inputs with env ${names.username} for the username and ${names.password} for the password, labeled with ${origin}. Then open the page again. Never ask for the password in the chat.`;
};
var runBasicAuthCommand = async (args, env = process.env) => {
	const [origin, intakeUrl] = args;
	let url;
	try {
		url = new URL(intakeUrl);
	} catch {
		url = null;
	}
	if (typeof origin !== "string" || originOf$1(origin) !== origin || !url || url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.pathname.startsWith("/basic-auth/")) {
		console.error("Usage: basic-auth <origin> <the http://127.0.0.1 address>, both as the browser notice gives them");
		return 2;
	}
	const names = basicAuthEnv(origin);
	const username = env[names.username];
	const password = env[names.password] ?? "";
	if (!username) {
		console.error(`${names.username} is empty`);
		return 2;
	}
	const response = await fetch(url, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({
			origin,
			username,
			password
		})
	}).catch((error) => ({
		ok: false,
		status: 0,
		error
	}));
	if (response.ok) {
		console.log("The browser has the credentials. Open the page again.");
		return 0;
	}
	console.error(response.status === 404 ? `That address expired, was used, or is not for ${origin}. Open the page again for a new one.` : `The browser service did not answer (${response.status || response.error?.message}).`);
	return 1;
};
// src/inspector-format.js
var REDACTED = "[REDACTED]";
var BODY_LIMIT = 8e3;
var sensitiveName = (name) => /auth|cookie|password|passwd|secret|token|credential|apikey|accesskey|privatekey|sessionid|signature|csrf|xsrf|^key$|^code$/i.test(String(name).replace(/[^a-z0-9]/gi, ""));
var boundedString = (value, maxChars, fallback = "") => {
	try {
		return String.prototype.valueOf.call(value).slice(0, maxChars);
	} catch {
		return fallback;
	}
};
var redactUrl = (value, maxChars = 2048) => {
	const source = boundedString(value, 1e400).trim().replace(/[\t\n\r]/g, "");
	if (!source) return "";
	try {
		const absolute = URL.canParse(source);
		const url = new URL(source, "https://inspector.invalid");
		if (!url.host && !["file:", "about:"].includes(url.protocol)) return `${url.protocol}[redacted]`.slice(0, maxChars);
		url.username = "";
		url.password = "";
		for (const key of Array.from(url.searchParams.keys())) if (sensitiveName(key)) url.searchParams.set(key, REDACTED);
		if (url.hash.includes("=")) {
			const hash = url.hash.slice(1);
			const queryStart = hash.indexOf("?") + 1;
			const params = new URLSearchParams(hash.slice(queryStart));
			for (const key of Array.from(params.keys())) if (sensitiveName(key)) params.set(key, REDACTED);
			url.hash = hash.slice(0, queryStart) + params.toString();
		}
		return (absolute ? url.href : /^[/\\]{2}/.test(source) ? url.href.slice(url.protocol.length) : source.split(/[?#]/, 1)[0] + url.search + url.hash).slice(0, maxChars);
	} catch {
		return "[Invalid URL]".slice(0, maxChars);
	}
};
var redactTextUrls = (text) => text.replace(/\b(?:https?|wss?|file):\/\/[^\s<>"']+/gi, (url) => redactUrl(url));
var formatHeaders = (headers) => {
	const output = [];
	let truncated = false;
	if (headers == null || Object.getPrototypeOf(headers) !== Object.prototype) return {
		headers: output,
		truncated
	};
	for (const [rawName, rawValue] of Object.entries(headers)) {
		if (output.length === 64) {
			truncated = true;
			break;
		}
		const name = boundedString(rawName, 256);
		const rawText = boundedString(rawValue, 1e400);
		const value = sensitiveName(rawName) ? REDACTED : [
			"location",
			"referer",
			"content-location"
		].includes(rawName.toLowerCase()) ? redactUrl(rawText, 1e400) : redactTextUrls(rawText);
		truncated ||= name.length !== rawName.length || value.length > 1024;
		output.push({
			name,
			value: value.slice(0, 1024)
		});
	}
	return {
		headers: output,
		truncated
	};
};
var formatRemoteObject = (remoteObject, maxChars = 4e3) => {
	const remote = remoteObject ?? {};
	let text = boundedString(remote.description, maxChars + 1, "undefined");
	let truncated = false;
	if (remote.type === "string") text = boundedString(remote.value, maxChars + 1, text);
	else if (remote.type === "undefined") text = "undefined";
	else if (remote.type === "boolean") text = remote.value === true ? "true" : "false";
	else if (remote.type === "number" || remote.type === "bigint") text = boundedString(remote.unserializableValue, maxChars + 1, Number.isFinite(remote.value) ? String(remote.value) : text);
	else if (remote.subtype === "null") text = "null";
	else if (Array.isArray(remote.preview?.properties)) {
		const properties = remote.preview.properties.slice(0, 10).map((property) => {
			const name = boundedString(property?.name, 128);
			const value = sensitiveName(boundedString(property?.name, 1e400)) ? REDACTED : boundedString(property?.value, maxChars + 1, boundedString(property?.type, 64, "object"));
			return `${name}: ${property?.type === "string" && value !== REDACTED ? JSON.stringify(value) : value}`;
		});
		truncated = remote.preview.overflow === true || remote.preview.properties.length > 10;
		text = `${remote.subtype === "array" ? "[" : "{"}${properties.join(", ")}${remote.subtype === "array" ? "]" : "}"}`;
	}
	truncated ||= text.length > maxChars;
	text = redactTextUrls(text);
	return {
		text: text.slice(0, maxChars),
		truncated: truncated || text.length > maxChars
	};
};
var formatConsoleEvent = (method, params, id) => {
	if (!["Runtime.consoleAPICalled", "Runtime.exceptionThrown"].includes(method)) return null;
	const event = params ?? {};
	const exception = method === "Runtime.exceptionThrown";
	const details = event.exceptionDetails ?? {};
	const frames = exception ? details.stackTrace?.callFrames : event.stackTrace?.callFrames;
	const frame = Array.isArray(frames) ? frames[0] : null;
	const args = Array.isArray(event.args) ? event.args : [];
	const parts = exception ? [formatRemoteObject(details.exception ?? {
		type: "string",
		value: details.text
	})] : args.slice(0, 32).map((value) => formatRemoteObject(value));
	const text = parts.map((part) => part.text).join(" ");
	const levels = {
		debug: "debug",
		info: "info",
		warning: "warning",
		warn: "warning",
		error: "error",
		assert: "error"
	};
	const consoleType = boundedString(event.type, 64);
	const line = exception ? details.lineNumber ?? frame?.lineNumber : frame?.lineNumber;
	return {
		id: boundedString(id, 128),
		timestamp: Number.isFinite(event.timestamp) && event.timestamp >= 0 && event.timestamp <= 864e13 ? event.timestamp : Date.now(),
		level: exception ? "error" : Object.hasOwn(levels, consoleType) ? levels[consoleType] : "log",
		text: text.slice(0, 4e3),
		source: redactUrl(exception ? details.url || frame?.url : frame?.url),
		line: Number.isInteger(line) && line >= 0 ? line : null,
		truncated: text.length > 4e3 || parts.some((part) => part.truncated) || args.length > 32
	};
};
var redactJsonValue = (value) => {
	if (Array.isArray(value)) return value.map(redactJsonValue);
	if (!value || typeof value !== "object") return value;
	return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sensitiveName(key) ? REDACTED : redactJsonValue(item)]));
};
var redactJsonBody = (text) => {
	try {
		return JSON.stringify(redactJsonValue(JSON.parse(text)), null, 2);
	} catch {
		return null;
	}
};
var normalizeBody = (body, base64Encoded, mimeType) => {
	const mime = boundedString(mimeType, 256).toLowerCase();
	const type = mime.split(";", 1)[0].trim();
	const unsupported = {
		text: null,
		truncated: false,
		supported: false
	};
	if (!/^text\/|^(?:application\/(?:json|javascript|x-javascript|xml|x-www-form-urlencoded)|[^/]+\/[^;]+\+(?:json|xml))$/.test(type)) return unsupported;
	if (/charset\s*=/.test(mime) && !/charset\s*=\s*["']?(?:utf-?8|us-ascii)(?:["';\s]|$)/.test(mime)) return unsupported;
	let text = boundedString(body, 1e400, null);
	if (text === null) return unsupported;
	let truncated = false;
	if (base64Encoded === true) {
		const prefix = text.slice(0, 42672);
		if (text.length % 4 !== 0 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(prefix)) return unsupported;
		try {
			truncated = text.length > prefix.length;
			text = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.from(prefix, "base64"), { stream: truncated });
		} catch {
			return unsupported;
		}
	}
	if (type.endsWith("json") && text) {
		const redacted = truncated ? null : redactJsonBody(text);
		if (redacted === null) return unsupported;
		text = redacted;
	}
	truncated ||= text.length > BODY_LIMIT;
	text = text.slice(0, 8001);
	if (type === "application/x-www-form-urlencoded") text = text.split("&").map((part) => {
		const equals = part.indexOf("=");
		if (equals < 0) return part;
		return sensitiveName(new URLSearchParams(part).keys().next().value) ? `${part.slice(0, equals + 1)}${encodeURIComponent(REDACTED)}` : part;
	}).join("&");
	return {
		text: text.slice(0, BODY_LIMIT),
		truncated: truncated || text.length > BODY_LIMIT,
		supported: true
	};
};
// src/shared/i18n.ts
var LOCALES = ["en", "es"];
var match = (tag) => {
	const base = tag?.trim().toLowerCase().split(/[-_]/)[0];
	return LOCALES.find((one) => one === base) ?? null;
};
/** A service's: the tag it was given (`query.locale`), else English. Never the machine's language. */
var pickLocale = (tag) => match(tag) ?? "en";
var current = "en";
/** The locale now; what reads it is subscribed when a framework called `trackLocale`. */
var getLocale = () => {
	return current;
};
var made = /* @__PURE__ */ new Map();
var cached = (kind, locale, options, make) => {
	const key = `${kind} ${locale} ${JSON.stringify(options)}`;
	if (!made.has(key)) made.set(key, make());
	return made.get(key);
};
var formatNumber = (value, { locale = getLocale(), ...options } = {}) => cached("n", locale, options, () => new Intl.NumberFormat(locale, options)).format(value);
var PLURAL = /\{(\w+), plural,((?:\s*=?\w+\s*\{(?:[^{}]|\{\w+\})*\})+)\s*\}/g;
var FORM = /(=?\w+)\s*\{((?:[^{}]|\{\w+\})*)\}/g;
/** `{name}` from `params`, numbers formatted; `{n, plural, =0 {…} one {# …} other {# …}}`, `#` being n. */
var interpolate = (template, params = {}, locale = getLocale()) => template.replaceAll(PLURAL, (_, name, forms) => {
	const count = Number(params[name]);
	const rules = cached("p", locale, {}, () => new Intl.PluralRules(locale));
	const found = new Map([...forms.matchAll(FORM)].map(([, which, text]) => [which, text]));
	return (found.get(`=${count}`) ?? found.get(rules.select(count)) ?? found.get("other") ?? "").replaceAll("#", `{${name}}`);
}).replaceAll(/\{(\w+)\}/g, (whole, name) => {
	const value = params[name];
	if (value === void 0) return whole;
	return typeof value === "number" ? formatNumber(value, { locale }) : value;
});
/** `t(key, params?, locale = getLocale())` over an extension's dictionaries. */
var createTranslate = (dictionaries) => (key, params, locale = getLocale()) => interpolate(dictionaries[locale][key], params, locale);
// src/messages.ts
var t = createTranslate({
	en: {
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
		"viewport.preset": "{name} {width} × {height}",
		"viewport.custom": "Custom size…",
		"viewport.current": "Custom {width} × {height}",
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
		"console.signIn": "{origin} asks for a username and password (HTTP authentication), and the browser has none for it.",
		"console.signInRefused": "{origin} refused the username and password the browser had.",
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
		"section.keptProfile": "Kept sign-ins",
		"section.keptProfileTooltip": "Cookies, sign-ins, and site data that the browsers of {project} keep",
		"section.forget": "Forget",
		"section.forgetConfirm": "Forget them?",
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
		"error.forgetFailed": "Could not delete the project's kept sign-ins: {reason}",
		"error.tapToType": "Tap the page to take control, then type",
		"error.tabGone": "That tab is no longer open",
		"error.absoluteUrl": "Open an absolute http(s) URL",
		"error.navigationFailed": "Navigation failed: {reason}",
		"error.nothingBack": "There is nothing to go back to",
		"error.nothingForward": "There is nothing to go forward to",
		"error.noDialog": "The page has no dialog open",
		"error.chromeStopped": "Chrome for this chat stopped unexpectedly; retry the action to start a new browser",
		"error.chromeSandbox": "Chrome could not start its sandbox. If the service runs in a container or as root, set \"noSandbox\": true in config.json and restart the extension",
		"error.cancelled": "Browser action was cancelled",
		"error.timeout": "The page did not respond in time",
		"error.unknown": "Unknown browser state"
	},
	es: {
		"common.cancel": "Cancelar",
		"common.yes": "Sí",
		"common.no": "No",
		"nav.back": "Atrás",
		"nav.forward": "Adelante",
		"nav.reload": "Recargar",
		"nav.stop": "Detener la carga",
		"dock.session": "Sesión del navegador",
		"dock.typingField": "Texto para escribir en la página",
		"dock.address": "Dirección",
		"dock.pages": "Páginas",
		"dock.newTab": "Pestaña nueva",
		"dock.closeTab": "Cerrar {page}",
		"dock.openForChat": "Abrir para este chat",
		"dock.openForChatTitle": "Abrir un navegador para {chat}",
		"dock.project": "proyecto",
		"dock.selectMenusOn": "Desactivar los menús de selección nativos visibles",
		"dock.selectMenusOff": "Mostrar los menús de selección nativos en el navegador compartido",
		"dock.devtoolsOpen": "Cerrar las DevTools de Chrome y mostrar la página",
		"dock.devtoolsClosed": "Abrir las DevTools de Chrome para esta página",
		"dock.keyboardHide": "Ocultar el teclado",
		"dock.keyboardType": "Escribir en la página con el teclado",
		"dock.keyboardTakeControl": "Toca un campo de la página para tomar el control y luego escribe en él",
		"dock.problems": "{errors, plural, one {# error} other {# errores}} y {warnings, plural, one {# aviso} other {# avisos}} en esta página.",
		"dock.problemsHide": "Ocultar la lista.",
		"dock.problemsShow": "Mostrarlos bajo la barra de direcciones.",
		"dock.serviceStatus": "El servicio respondió {status}",
		"dock.commandFailed": "Falló la orden al navegador",
		"dock.serviceUnavailable": "El servicio del navegador no está disponible",
		"dock.typingFailed": "No se pudo escribir",
		"dock.copyTooLong": "Este texto es demasiado largo para copiarlo desde el navegador compartido.",
		"dock.copySelectFirst": "Selecciona texto en la página para copiarlo.",
		"dock.copyReady": "El texto copiado está listo.",
		"viewport.group": "Ventana",
		"viewport.size": "Tamaño de la ventana",
		"viewport.fit": "Ajustar al panel",
		"viewport.mobile": "Móvil",
		"viewport.tablet": "Tableta",
		"viewport.desktop": "Escritorio",
		"viewport.preset": "{name} {width} × {height}",
		"viewport.custom": "Otro tamaño…",
		"viewport.current": "Otro: {width} × {height}",
		"viewport.rotate": "Girar la ventana",
		"viewport.emulateMobile": "Emular un dispositivo móvil",
		"viewport.width": "Ancho de la ventana",
		"viewport.height": "Alto de la ventana",
		"viewport.pixels": "Un número entero de píxeles hasta {max}",
		"viewport.apply": "Aplicar este tamaño",
		"viewport.agentChose": "El agente eligió este tamaño. Elige otro para tomarlo tú.",
		"console.label": "Errores y avisos de la página",
		"console.header": "Errores y avisos desde que cargó esta página. Browser inspector, en Páginas de extensiones, tiene la consola y la red completas.",
		"console.list": "Errores y avisos desde que cargó esta página",
		"console.error": "Error",
		"console.warning": "Aviso",
		"console.empty": "Ningún error ni aviso desde que cargó esta página.",
		"console.signIn": "{origin} pide un usuario y una contraseña (autenticación HTTP), y el navegador no tiene ninguno para ese sitio.",
		"console.signInRefused": "{origin} rechazó el usuario y la contraseña que tenía el navegador.",
		"dialog.label": "La página pregunta",
		"dialog.answer": "Respuesta",
		"dialog.ok": "Aceptar",
		"dialog.confirm": "La página te pide confirmar",
		"status.ready": "Haz clic o escribe en la página para tomar el control. Escribe una dirección y pulsa Intro para ir a ella.",
		"status.waitingForChat": "Abre el navegador de este chat o pide al agente que use openchamber_web",
		"status.waiting": "Pide al agente que abra una página con openchamber_web",
		"status.waitingTitle": "El navegador arranca con la primera acción del agente en un chat, o cuando lo abres para el chat que estás viendo.",
		"status.youControl": "Tienes el control de la página, así que esta barra también actúa sobre ella.",
		"status.otherControls": "Otra persona tiene el control de la página. La barra vuelve a funcionar cuando lo devuelva.",
		"status.agent": "Esperando a que termine la acción del agente",
		"inspector.title": "Inspector del navegador",
		"inspector.starting": "Iniciando la captura",
		"inspector.hint": "La captura empieza al abrir el inspector. Al cerrarlo se borra lo capturado.",
		"inspector.emptyTitle": "Abre una página en Server Browser para inspeccionarla",
		"inspector.emptyBody": "El inspector sigue la pestaña visible en Server Browser y vuelve a revisar cada dos segundos.",
		"inspector.console": "Consola",
		"inspector.consoleMessages": "Mensajes de la consola",
		"inspector.runPlaceholder": "Ejecuta JavaScript en la página",
		"inspector.runLabel": "JavaScript para ejecutar en la página",
		"inspector.runHint": "Ctrl/Cmd+Intro para ejecutar. Intro añade una línea.",
		"inspector.network": "Red",
		"inspector.requests": "Solicitudes capturadas",
		"inspector.details": "Detalles de la solicitud",
		"inspector.method": "Método",
		"inspector.status": "Estado",
		"inspector.url": "URL",
		"inspector.type": "Tipo",
		"inspector.size": "Tamaño",
		"inspector.time": "Tiempo",
		"inspector.filter": "Filtrar mensajes o solicitudes",
		"inspector.filterLabel": "Filtrar las entradas del inspector",
		"inspector.omitted": "Entradas omitidas: {n}",
		"inspector.debug": "Depuración",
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
		"inspector.cached": "{type} (caché)",
		"inspector.milliseconds": "{ms} ms",
		"inspector.closeDetails": "Cerrar los detalles de la solicitud",
		"inspector.general": "General",
		"inspector.contentType": "Tipo de contenido",
		"inspector.state": "Situación",
		"inspector.duration": "Duración",
		"inspector.transferred": "Transferido",
		"inspector.fromCache": "De la caché",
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
		"inspector.bodyUnavailable": "Los cuerpos de esta solicitud ya no están disponibles.",
		"inspector.bodyUnsupported": "No se puede previsualizar el cuerpo de esta respuesta.",
		"inspector.noPage": "No hay ninguna página del navegador visible",
		"inspector.captureFailed": "No se pudo iniciar la captura",
		"inspector.tryAgain": "Reintentar",
		"inspector.visibleTab": "la pestaña visible",
		"inspector.capturing": "Capturando {tab}",
		"inspector.capturingNewTab": "Capturando una pestaña nueva",
		"inspector.clear": "Limpiar",
		"inspector.previous": "Orden anterior",
		"inspector.next": "Orden siguiente",
		"inspector.run": "Ejecutar",
		"inspector.running": "Ejecutando",
		"inspector.tooLong": "Escribe JavaScript de {max} caracteres como máximo.",
		"inspector.notCapturing": "El inspector todavía no está capturando una página.",
		"inspector.evaluationTimeout": "El JavaScript superó el tiempo. Puede que la página aún lo esté ejecutando.",
		"inspector.evaluationFailed": "No se pudo ejecutar el JavaScript. Inténtalo de nuevo.",
		"inspector.busy": "Otra orden sigue en curso, o el JavaScript es demasiado largo.",
		"inspector.requestGone": "Esta solicitud ya no está disponible.",
		"inspector.requestFailed": "No se pudieron cargar los detalles de la solicitud. Inténtalo de nuevo.",
		"inspector.serviceStatus": "El servicio del navegador respondió {status}",
		"inspectorError.unavailable": "El inspector necesita una pestaña abierta del navegador",
		"inspectorError.invalidRequest": "La solicitud al inspector no es válida u otra solicitud sigue en curso",
		"inspectorError.captureGone": "Esta captura del inspector ya no está disponible",
		"inspectorError.evaluationFailed": "No se pudo ejecutar JavaScript en esta página",
		"inspectorError.evaluationTimeout": "La evaluación de JavaScript superó el tiempo límite",
		"inspectorError.requestGone": "Esta solicitud capturada ya no está disponible",
		"inspectorError.requestFailed": "No se pudo leer la solicitud capturada",
		"inspectorError.captureFailed": "No se pudo iniciar el inspector del navegador",
		"inspectorError.agentActive": "El agente está usando el navegador; ejecuta JavaScript cuando termine su acción",
		"section.memory": "Memoria del Chrome del servidor para {n, plural, one {un navegador} other {# navegadores}}, en todos los proyectos",
		"section.agentWorking": "El agente trabaja",
		"section.youControl": "Tienes el control",
		"section.idle": "Inactivo",
		"section.tabs": "{n, plural, one {# pestaña} other {# pestañas}}",
		"section.chat": "chat {id}",
		"section.close": "Cerrar",
		"section.closeConfirm": "¿Cerrarlo?",
		"section.noneInProject": "Ningún navegador en este proyecto. El agente abre uno con openchamber_web.",
		"section.noneYet": "Todavía no hay navegador. El agente abre uno con openchamber_web.",
		"section.keptProfile": "Sesiones guardadas",
		"section.keptProfileTooltip": "Cookies, sesiones iniciadas y datos de sitios que guardan los navegadores de {project}",
		"section.forget": "Olvidar",
		"section.forgetConfirm": "¿Olvidarlas?",
		"menu.copy": "Copiar",
		"menu.paste": "Pegar",
		"notice.chromeStopped": "Chrome se detuvo inesperadamente. La próxima acción del navegador en este chat abre uno nuevo.",
		"error.dockLocked": "Los controles de la barra solo funcionan mientras nadie usa la superficie compartida, o para quien tiene el control",
		"error.viewChanged": "La vista del navegador cambió antes de que se ejecutara la orden",
		"error.dialogOpen": "La página espera una respuesta a su diálogo; respóndelo primero en el panel",
		"error.noScope": "Todavía no hay ningún navegador disponible",
		"error.scopeGone": "El navegador elegido ya no existe",
		"error.scopeLimit": "El límite de navegadores ({max}) está ocupado por chats activos en el último minuto; inténtalo de nuevo en un momento",
		"error.alreadyClosed": "Este navegador ya está cerrado",
		"error.forgetFailed": "No se pudieron borrar las sesiones guardadas del proyecto: {reason}",
		"error.tapToType": "Toca la página para tomar el control y luego escribe",
		"error.tabGone": "Esa pestaña ya no está abierta",
		"error.absoluteUrl": "Abre una URL http(s) absoluta",
		"error.navigationFailed": "Falló la navegación: {reason}",
		"error.nothingBack": "No hay nada a lo que volver",
		"error.nothingForward": "No hay nada a lo que avanzar",
		"error.noDialog": "La página no tiene ningún diálogo abierto",
		"error.chromeStopped": "El Chrome de este chat se detuvo inesperadamente; repite la acción para abrir un navegador nuevo",
		"error.chromeSandbox": "Chrome no pudo iniciar su sandbox. Si el servicio corre en un contenedor o como root, pon \"noSandbox\": true en config.json y reinicia la extensión",
		"error.cancelled": "Se canceló la acción del navegador",
		"error.timeout": "La página no respondió a tiempo",
		"error.unknown": "Estado del navegador desconocido"
	}
});
// src/phrase.js
var PhraseError = class extends Error {
	constructor(key, params) {
		super(t(key, params, "en"));
		this.key = key;
		this.params = params;
	}
	say(locale) {
		return t(this.key, this.params, locale);
	}
};
// src/inspector.js
var MAX_CONSOLE_ROWS = 300;
var MAX_NETWORK_ROWS = 200;
var MAX_CAPTURE_BYTES = 2097152;
var MAX_BATCH_BYTES = 49152;
var MAX_BATCH_ROWS = 32;
var MAX_REPLY_BYTES = 65536;
var MAX_EXPRESSION_CHARS = 16e3;
var OPERATION_TIMEOUT_MS = 5e3;
var CAPTURE_IDLE_MS = 3e4;
var MESSAGES = Object.freeze({
	UNAVAILABLE: "inspectorError.unavailable",
	INVALID_REQUEST: "inspectorError.invalidRequest",
	CAPTURE_GONE: "inspectorError.captureGone",
	EVALUATION_FAILED: "inspectorError.evaluationFailed",
	EVALUATION_TIMEOUT: "inspectorError.evaluationTimeout",
	REQUEST_GONE: "inspectorError.requestGone",
	REQUEST_FAILED: "inspectorError.requestFailed",
	CAPTURE_FAILED: "inspectorError.captureFailed",
	AGENT_ACTIVE: "inspectorError.agentActive",
	DIALOG_OPEN: "error.dialogOpen"
});
var InspectorError = class extends PhraseError {
	constructor(code) {
		super(MESSAGES[code]);
		this.code = code;
	}
};
var byteLength = (value) => Buffer.byteLength(JSON.stringify(value), "utf8");
var finiteOrNull = (value) => Number.isFinite(value) && value >= 0 ? value : null;
var fitReply = (message) => {
	while (byteLength(message) >= MAX_REPLY_BYTES) {
		message.truncated = true;
		if (message.requestHeaders?.length || message.responseHeaders?.length) (message.requestHeaders.length >= message.responseHeaders.length ? message.requestHeaders : message.responseHeaders).pop();
		else if (message.requestBody?.length || message.responseBody?.length) {
			const key = (message.requestBody?.length ?? 0) >= (message.responseBody?.length ?? 0) ? "requestBody" : "responseBody";
			message[key] = message[key].slice(0, Math.floor(message[key].length / 2));
		} else message.text = message.text.slice(0, Math.floor(message.text.length / 2));
	}
	return message;
};
var withDeadline = (operation) => new Promise((resolve) => {
	const timer = setTimeout(() => resolve({ timedOut: true }), OPERATION_TIMEOUT_MS);
	timer.unref?.();
	operation.then((value) => resolve({ value }), (error) => resolve({ error })).finally(() => clearTimeout(timer));
});
var completeResponse = (entry, response, timestamp, state = "pending") => {
	const headers = formatHeaders(response?.headers);
	return {
		...entry,
		responseHeaders: headers.headers,
		truncated: entry.truncated || headers.truncated,
		row: {
			...entry.row,
			status: Number.isInteger(response?.status) ? finiteOrNull(response.status) : null,
			statusText: boundedString(response?.statusText, 128),
			mimeType: boundedString(response?.mimeType, 128),
			encodedBytes: finiteOrNull(response?.encodedDataLength),
			state,
			durationMs: state === "complete" && Number.isFinite(timestamp) ? finiteOrNull(Math.max(0, (timestamp - entry.started) * 1e3)) : null,
			fromCache: entry.row.fromCache || response?.fromDiskCache === true || response?.fromServiceWorker === true || response?.fromPrefetchCache === true
		}
	};
};
var createCapture = ({ captureId, tab, startedAt }) => {
	const consoleRows = /* @__PURE__ */ new Map();
	const networkRows = /* @__PURE__ */ new Map();
	const activeRequests = /* @__PURE__ */ new Map();
	let revision = 0;
	let retainedBytes = 0;
	let nextId = 0;
	let droppedConsole = 0;
	let droppedNetwork = 0;
	const store = (rows, entry) => {
		const previous = rows.get(entry.row.id);
		if (previous) retainedBytes -= previous.bytes;
		revision += 1;
		const stored = {
			...entry,
			revision,
			bytes: byteLength(entry)
		};
		rows.delete(entry.row.id);
		rows.set(entry.row.id, stored);
		retainedBytes += stored.bytes;
	};
	const evict = (rows, id) => {
		const entry = rows.get(id);
		if (!entry) return;
		rows.delete(id);
		retainedBytes -= entry.bytes;
		if (rows === networkRows) {
			if (activeRequests.get(entry.requestId) === id) activeRequests.delete(entry.requestId);
			droppedNetwork += 1;
		} else droppedConsole += 1;
	};
	const trim = () => {
		while (consoleRows.size > MAX_CONSOLE_ROWS) evict(consoleRows, consoleRows.keys().next().value);
		while (networkRows.size > MAX_NETWORK_ROWS) evict(networkRows, networkRows.keys().next().value);
		while (retainedBytes > MAX_CAPTURE_BYTES && (consoleRows.size || networkRows.size)) {
			const rows = consoleRows.size ? consoleRows : networkRows;
			evict(rows, rows.keys().next().value);
		}
	};
	const event = (method, params) => {
		if (method === "Runtime.consoleAPICalled" || method === "Runtime.exceptionThrown") {
			if (Number.isFinite(params?.timestamp) && params.timestamp < startedAt) return;
			const row = formatConsoleEvent(method, params, `${captureId}:c${++nextId}`);
			if (!row) return;
			store(consoleRows, { row });
			trim();
			return;
		}
		const requestId = boundedString(params?.requestId, 129);
		if (!requestId || requestId.length > 128) return;
		const current = networkRows.get(activeRequests.get(requestId));
		if (method === "Network.requestWillBeSent") {
			if (!params.request || !Number.isFinite(params.timestamp)) return;
			if (current) {
				if (!params.redirectResponse) return;
				store(networkRows, {
					...completeResponse(current, params.redirectResponse, params.timestamp, "complete"),
					redirected: true
				});
			}
			const headers = formatHeaders(params.request.headers);
			const timestamp = params.wallTime * 1e3;
			const row = {
				id: `${captureId}:n${++nextId}`,
				timestamp: Number.isFinite(timestamp) && timestamp >= 0 && timestamp <= 864e13 ? timestamp : Date.now(),
				method: boundedString(params.request.method, 128),
				url: redactUrl(params.request.url),
				resourceType: boundedString(params.type, 128),
				status: null,
				statusText: "",
				mimeType: "",
				durationMs: null,
				encodedBytes: null,
				state: "pending",
				failureText: null,
				fromCache: false
			};
			activeRequests.set(requestId, row.id);
			store(networkRows, {
				row,
				requestId,
				started: params.timestamp,
				requestHeaders: headers.headers,
				responseHeaders: [],
				hasPostData: params.request.hasPostData === true,
				redirected: false,
				truncated: headers.truncated
			});
			trim();
			return;
		}
		if (!current) return;
		if (method === "Network.responseReceived") store(networkRows, completeResponse(current, params.response, params.timestamp));
		else if (method === "Network.requestServedFromCache") store(networkRows, {
			...current,
			row: {
				...current.row,
				fromCache: true
			}
		});
		else if (method === "Network.loadingFinished" || method === "Network.loadingFailed") {
			const failed = method === "Network.loadingFailed";
			const networkError = boundedString(params.errorText, 1024);
			store(networkRows, {
				...current,
				row: {
					...current.row,
					state: failed ? "failed" : "complete",
					encodedBytes: failed ? current.row.encodedBytes : finiteOrNull(params.encodedDataLength),
					durationMs: Number.isFinite(params.timestamp) ? finiteOrNull(Math.max(0, (params.timestamp - current.started) * 1e3)) : null,
					failureText: failed ? params.canceled === true ? "Request canceled" : /^net::ERR_[A-Z0-9_]+$/.test(networkError) ? networkError : params.blockedReason ? "Request blocked" : "Request failed" : null
				}
			});
		} else return;
		trim();
	};
	const batch = (after) => {
		const changed = [...consoleRows.values(), ...networkRows.values()].filter((entry) => entry.revision > after).toSorted((left, right) => left.revision - right.revision);
		const reply = {
			cursor: after,
			more: false,
			console: [],
			network: [],
			droppedConsole,
			droppedNetwork
		};
		let bytes = byteLength(reply);
		for (const entry of changed) {
			const rowBytes = byteLength(entry.row) + 1;
			if (reply.console.length + reply.network.length === MAX_BATCH_ROWS || bytes + rowBytes > MAX_BATCH_BYTES) {
				reply.more = true;
				break;
			}
			(consoleRows.get(entry.row.id) === entry ? reply.console : reply.network).push(entry.row);
			reply.cursor = entry.revision;
			bytes += rowBytes;
		}
		return reply;
	};
	const clear = (scope) => {
		const rows = scope === "console" ? consoleRows : networkRows;
		for (const entry of rows.values()) retainedBytes -= entry.bytes;
		rows.clear();
		if (scope === "console") droppedConsole = 0;
		else {
			activeRequests.clear();
			droppedNetwork = 0;
		}
	};
	return {
		captureId,
		tab,
		event,
		batch,
		clear,
		request: (entryId) => networkRows.get(entryId) ?? null
	};
};
var createInspector = ({ send }) => {
	const captures = /* @__PURE__ */ new Map();
	const networkUsers = /* @__PURE__ */ new Map();
	const end = (capture) => {
		if (captures.get(capture.captureId) !== capture) return;
		captures.delete(capture.captureId);
		clearTimeout(capture.idleTimer);
		const users = (networkUsers.get(capture.tab.sessionId) ?? 1) - 1;
		if (users > 0) {
			networkUsers.set(capture.tab.sessionId, users);
			return;
		}
		networkUsers.delete(capture.tab.sessionId);
		send(capture.tab.sessionId, "Network.disable").catch(() => {});
	};
	const keepAlive = (capture) => {
		clearTimeout(capture.idleTimer);
		capture.idleTimer = setTimeout(() => end(capture), CAPTURE_IDLE_MS);
		capture.idleTimer.unref?.();
	};
	const requireCapture = (captureId) => {
		const capture = captures.get(captureId);
		if (!capture) throw new InspectorError("CAPTURE_GONE");
		keepAlive(capture);
		return capture;
	};
	return {
		async start(tab) {
			if (!tab) throw new InspectorError("UNAVAILABLE");
			const capture = createCapture({
				captureId: crypto.randomUUID(),
				tab,
				startedAt: Date.now()
			});
			capture.navigationRevision = 0;
			capture.evaluating = false;
			capture.reading = false;
			const users = networkUsers.get(tab.sessionId) ?? 0;
			networkUsers.set(tab.sessionId, users + 1);
			captures.set(capture.captureId, capture);
			keepAlive(capture);
			if (users === 0) try {
				await send(tab.sessionId, "Network.enable");
			} catch {
				end(capture);
				throw new InspectorError("CAPTURE_FAILED");
			}
			return { captureId: capture.captureId };
		},
		event(sessionId, method, params) {
			for (const capture of captures.values()) {
				if (capture.tab.sessionId !== sessionId) continue;
				if (method === "Page.frameNavigated" && params?.frame && !params.frame.parentId || method === "Runtime.executionContextsCleared" || method === "Page.navigatedWithinDocument" && params?.frameId === capture.tab.mainFrameId) capture.navigationRevision += 1;
				capture.event(method, params);
			}
		},
		events(captureId, after) {
			const capture = requireCapture(captureId);
			return {
				...capture.batch(after),
				tab: {
					id: capture.tab.targetId,
					url: capture.tab.url,
					title: capture.tab.title
				}
			};
		},
		clear(captureId, scope) {
			requireCapture(captureId).clear(scope);
		},
		stop(captureId) {
			const capture = captures.get(captureId);
			if (capture) end(capture);
		},
		endTab(sessionId) {
			for (const capture of Array.from(captures.values())) if (capture.tab.sessionId === sessionId) end(capture);
		},
		async evaluate(captureId, expression) {
			const capture = requireCapture(captureId);
			if (typeof expression !== "string" || expression.length > MAX_EXPRESSION_CHARS || capture.evaluating) throw new InspectorError("INVALID_REQUEST");
			capture.evaluating = true;
			const navigationRevision = capture.navigationRevision;
			const { sessionId } = capture.tab;
			const objectGroup = `openchamber-inspector-${crypto.randomUUID()}`;
			const release = () => {
				send(sessionId, "Runtime.releaseObjectGroup", { objectGroup }).catch(() => {});
			};
			const pending = (async () => {
				let result = await send(sessionId, "Runtime.evaluate", {
					expression,
					objectGroup,
					awaitPromise: true,
					returnByValue: false,
					generatePreview: true,
					timeout: 1e3,
					silent: true,
					replMode: true,
					includeCommandLineAPI: true
				});
				if (result?.result?.subtype === "promise" && !result.exceptionDetails) result = await send(sessionId, "Runtime.awaitPromise", {
					promiseObjectId: result.result.objectId,
					returnByValue: false,
					generatePreview: true
				});
				return result;
			})();
			pending.finally(release).catch(() => {});
			const outcome = await withDeadline(pending);
			capture.evaluating = false;
			if (outcome.timedOut) throw new InspectorError("EVALUATION_TIMEOUT");
			if (outcome.error) throw new InspectorError(/timed out|timeout|execution was terminated/i.test(boundedString(outcome.error.message, 512)) ? "EVALUATION_TIMEOUT" : "EVALUATION_FAILED");
			const result = outcome.value;
			if (captures.get(captureId) !== capture || capture.navigationRevision !== navigationRevision || !result?.result && !result?.exceptionDetails) throw new InspectorError("EVALUATION_FAILED");
			const exception = result.exceptionDetails;
			return fitReply({
				...formatRemoteObject(exception?.exception ?? (exception ? {
					type: "string",
					value: exception.text
				} : result.result), 8e3),
				isError: Boolean(exception)
			});
		},
		async request(captureId, entryId, includeBody) {
			const capture = requireCapture(captureId);
			if (capture.reading) throw new InspectorError("INVALID_REQUEST");
			const entry = capture.request(entryId);
			if (!entry) throw new InspectorError("REQUEST_GONE");
			const response = {
				entryId,
				requestHeaders: entry.requestHeaders.slice(),
				responseHeaders: entry.responseHeaders.slice(),
				requestBody: null,
				responseBody: null,
				bodyState: "not-requested",
				truncated: entry.truncated
			};
			if (!includeBody) return fitReply(response);
			if (entry.redirected) return fitReply({
				...response,
				bodyState: "unsupported"
			});
			capture.reading = true;
			const { sessionId } = capture.tab;
			const outcome = await withDeadline((async () => {
				let unavailable = false;
				let unsupported = false;
				const requestMime = entry.requestHeaders.find((header) => header.name.toLowerCase() === "content-type")?.value ?? "";
				if (entry.hasPostData && !normalizeBody("", false, requestMime).supported) unsupported = true;
				else if (entry.hasPostData) try {
					const body = normalizeBody((await send(sessionId, "Network.getRequestPostData", { requestId: entry.requestId })).postData, false, requestMime);
					response.requestBody = body.text;
					response.truncated ||= body.truncated;
					unsupported ||= !body.supported;
				} catch {
					unavailable = true;
				}
				const current = capture.request(entryId);
				if (!current) throw new InspectorError("REQUEST_GONE");
				if (current.redirected) return {
					...response,
					requestBody: null,
					bodyState: "unsupported"
				};
				if (current.row.state !== "complete") unavailable = true;
				else if (!normalizeBody("", false, current.row.mimeType).supported) unsupported = true;
				else try {
					const result = await send(sessionId, "Network.getResponseBody", { requestId: entry.requestId });
					const body = normalizeBody(result.body, result.base64Encoded, current.row.mimeType);
					response.responseBody = body.text;
					response.truncated ||= body.truncated;
					unsupported ||= !body.supported;
				} catch {
					unavailable = true;
				}
				response.bodyState = unavailable ? "unavailable" : unsupported ? "unsupported" : "available";
				return response;
			})());
			capture.reading = false;
			if (outcome.error instanceof InspectorError) throw outcome.error;
			if (outcome.timedOut || outcome.error || captures.get(captureId) !== capture || !capture.request(entryId)) throw new InspectorError("REQUEST_FAILED");
			return fitReply(outcome.value);
		},
		close() {
			for (const capture of Array.from(captures.values())) end(capture);
		}
	};
};
// src/viewports.js
var PRESETS = Object.freeze({
	mobile: Object.freeze({
		width: 390,
		height: 844,
		mobile: true
	}),
	tablet: Object.freeze({
		width: 768,
		height: 1024,
		mobile: false
	}),
	desktop: Object.freeze({
		width: 1440,
		height: 900,
		mobile: false
	})
});
var MAX_VIEWPORT_DIMENSION = 3840;
var viewerScale = (ratio) => Number.isFinite(ratio) ? Math.min(3, Math.max(1, Math.round(ratio))) : 1;
var presetViewport = (mode) => PRESETS[mode] ?? null;
var MIN_FIT_HEIGHT = 480;
var fitPanel = ({ width, height }) => ({
	width,
	height: Math.max(MIN_FIT_HEIGHT, height)
});
var viewportSummary = ({ width, height }) => {
	for (const [mode, preset] of Object.entries(PRESETS)) if (preset.width === width && preset.height === height) return {
		mode,
		width,
		height
	};
	return {
		mode: "custom",
		width,
		height
	};
};
var cssDimension = (value, devicePixelRatio) => Math.min(MAX_VIEWPORT_DIMENSION, Math.max(1, Math.round(value / devicePixelRatio)));
var cssSize = ({ width, height }, devicePixelRatio) => ({
	width: cssDimension(width, devicePixelRatio),
	height: cssDimension(height, devicePixelRatio)
});
var applyViewport = (cdp, sessionId, viewport) => cdp.sendSession(sessionId, "Emulation.setDeviceMetricsOverride", {
	width: viewport.width,
	height: viewport.height,
	deviceScaleFactor: viewport.deviceScaleFactor ?? 1,
	mobile: viewport.mobile
});
// src/browser-manager.js
var DEFAULT_MAX_SCOPES = 4;
var DEFAULT_IDLE_MS = 3e5;
var IDLE_SWEEP_INTERVAL_MS = 6e4;
var EVICTABLE_AFTER_MS = 6e4;
var scopeId = ({ directory, sessionId }) => JSON.stringify([directory, sessionId]);
var knownScope = (context) => context && typeof context.directory === "string" && context.directory.length > 0 && typeof context.sessionId === "string" && context.sessionId.length > 0;
var requireNoDialog = (entry, error = new PhraseError("error.dialogOpen")) => {
	if (entry.runtime.dialog) throw error;
	return entry;
};
var createBrowserManager = ({ createRuntime, maxScopes = DEFAULT_MAX_SCOPES, idleMs = DEFAULT_IDLE_MS, now = Date.now, setTimer = setTimeout, clearTimer = clearTimeout, onSessionsChanged = () => {} }) => {
	if (typeof createRuntime !== "function") throw new Error("createBrowserManager requires a runtime factory");
	if (!Number.isInteger(maxScopes) || maxScopes < 1) throw new Error("maxScopes must be a positive integer");
	const scopes = /* @__PURE__ */ new Map();
	let selectedScopeId = null;
	let controller = "none";
	let controllingViewer = null;
	let operationQueue = Promise.resolve();
	let frameState = null;
	let frameSequence = 0;
	let viewGeneration = 0;
	const frameControllers = /* @__PURE__ */ new Set();
	const selectionWaiters = /* @__PURE__ */ new Set();
	let surfaceViewport = null;
	let surfaceSize = null;
	let devicePixelRatio = null;
	let viewerTheme = null;
	let closed = false;
	let notice = null;
	const enqueue = (operation) => {
		const pending = operationQueue.catch(() => {}).then(operation);
		operationQueue = pending;
		return pending;
	};
	const touch = (entry) => {
		if (entry) entry.lastActivityAt = now();
	};
	const selected = () => selectedScopeId ? scopes.get(selectedScopeId) ?? null : null;
	let view = {
		key: null,
		firstSequence: 1
	};
	const observeView = () => {
		const entry = selected();
		const key = entry ? JSON.stringify([
			entry.id,
			entry.runtime.tabs?.find((tab) => tab.active)?.id ?? null,
			entry.runtime.devtoolsOpen === true
		]) : null;
		if (key !== view.key) view = {
			key,
			firstSequence: frameSequence + 1
		};
	};
	const shownEarlierView = (frameSeq) => {
		observeView();
		return Number.isInteger(frameSeq) && frameSeq > 0 && frameSeq < view.firstSequence;
	};
	const finishSelectionWaiter = (waiter, error = null) => {
		if (!selectionWaiters.delete(waiter)) return;
		clearTimeout(waiter.timer);
		waiter.signal?.removeEventListener("abort", waiter.onAbort);
		if (error) waiter.reject(error);
		else waiter.resolve(null);
	};
	const select = (entry) => {
		if (selectedScopeId === entry.id) return;
		for (const pending of frameControllers) pending.abort();
		selectedScopeId = entry.id;
		frameState = null;
		viewGeneration += 1;
		for (const waiter of selectionWaiters) finishSelectionWaiter(waiter);
	};
	const reportSessions = () => onSessionsChanged(Array.from(scopes.values(), (entry) => entry.sessionId));
	const removeScope = (entry) => {
		scopes.delete(entry.id);
		reportSessions();
		if (selectedScopeId === entry.id) {
			for (const pending of frameControllers) pending.abort();
			selectedScopeId = null;
			frameState = null;
			viewGeneration += 1;
		}
		return entry.runtime.close();
	};
	const selectLatest = () => {
		if (selectedScopeId) return null;
		const latest = [...scopes.values()].reduce((best, candidate) => !best || candidate.lastActivityAt > best.lastActivityAt ? candidate : best, null);
		if (!latest) return null;
		select(latest);
		return surfaceSize ? latest.runtime.surfaceResize(surfaceSize).catch(() => {}) : null;
	};
	const ensureScope = async (context) => {
		if (!knownScope(context)) throw new Error("Browser actions require both project and chat context; this host did not provide them");
		const id = scopeId(context);
		const existing = scopes.get(id);
		if (existing) return existing;
		if (scopes.size >= maxScopes) {
			const oldest = [...scopes.values()].filter((candidate) => now() - candidate.lastActivityAt >= EVICTABLE_AFTER_MS).reduce((best, candidate) => !best || candidate.lastActivityAt < best.lastActivityAt ? candidate : best, null);
			if (!oldest) throw new PhraseError("error.scopeLimit", { max: maxScopes });
			await removeScope(oldest);
			if (closed) throw new Error("Browser manager is closed");
		}
		const entry = {
			id,
			directory: context.directory,
			sessionId: context.sessionId,
			runtime: createRuntime(context),
			lastActivityAt: now(),
			handbacks: 0
		};
		scopes.set(id, entry);
		reportSessions();
		if (notice && scopeId(notice) === id) notice = null;
		entry.runtime.onDead(() => enqueue(async () => {
			if (scopes.get(id) !== entry) return;
			notice = {
				directory: entry.directory,
				sessionId: entry.sessionId,
				key: "notice.chromeStopped"
			};
			await removeScope(entry);
			await selectLatest();
		}).catch(() => {}));
		entry.runtime.onTabsChanged(() => {
			if (selectedScopeId === entry.id) viewGeneration += 1;
		});
		if (!selectedScopeId) {
			select(entry);
			if (surfaceSize) await entry.runtime.surfaceResize(surfaceSize);
		}
		return entry;
	};
	const requireSelected = () => {
		const entry = selected();
		if (!entry) throw new PhraseError("error.noScope");
		return entry;
	};
	const requireInspectable = () => {
		const entry = selected();
		if (!entry) throw new InspectorError("UNAVAILABLE");
		touch(entry);
		return entry;
	};
	const requireDockAccess = ({ viewer = null, frameSeq = null } = {}) => {
		if (controller !== "none" && !(controller === "user" && viewer !== null && viewer === controllingViewer)) throw new PhraseError("error.dockLocked");
		if (shownEarlierView(frameSeq)) throw new PhraseError("error.viewChanged");
	};
	const requireGeneration = (expectedGeneration) => {
		if (expectedGeneration !== viewGeneration) throw new PhraseError("error.viewChanged");
	};
	const dockCommand = (name, parameters, expectedGeneration, access) => enqueue(async () => {
		requireDockAccess(access);
		requireGeneration(expectedGeneration);
		const entry = requireSelected();
		touch(entry);
		await entry.runtime.command(name, parameters);
	});
	let sweepTimer = null;
	const sweepIdleScopes = () => enqueue(async () => {
		const cutoff = now() - idleMs;
		await Promise.all([...scopes.values()].filter((entry) => entry.lastActivityAt <= cutoff).map(removeScope));
		await selectLatest();
	});
	const scheduleSweep = () => {
		if (closed) return;
		sweepTimer = setTimer(() => {
			sweepTimer = null;
			sweepIdleScopes().catch(() => {}).finally(scheduleSweep);
		}, IDLE_SWEEP_INTERVAL_MS);
		sweepTimer?.unref?.();
	};
	scheduleSweep();
	return {
		get agentActive() {
			return selected()?.runtime.agentActive === true;
		},
		perform(action, parameters, signal, context) {
			return enqueue(async () => {
				if (closed) throw new Error("Browser manager is closed");
				if (controller === "user") throw new Error("The user controls the browser. Wait for them to hand control back: the openchamber tool's wait.start with source \"server-browser/handback\" wakes this chat when they do.");
				const entry = await ensureScope(context);
				touch(entry);
				try {
					return await entry.runtime.perform(action, parameters, signal);
				} finally {
					touch(entry);
				}
			});
		},
		state({ viewer = null } = {}, { problems = false, locale = "en" } = {}) {
			return {
				controller,
				viewerInControl: controller === "user" && viewer !== null && viewer === controllingViewer,
				selectedScopeId,
				generation: viewGeneration,
				notice: notice ? {
					directory: notice.directory,
					sessionId: notice.sessionId,
					message: t(notice.key, {}, locale)
				} : null,
				copy: selected()?.runtime.copyRequest ?? null,
				...problems ? { consoleProblems: selected()?.runtime.consoleProblems?.(void 0, locale) ?? [] } : {},
				scopes: Array.from(scopes.values(), (entry) => ({
					id: entry.id,
					directory: entry.directory,
					sessionId: entry.sessionId,
					selected: entry.id === selectedScopeId,
					url: entry.runtime.url ?? "about:blank",
					title: entry.runtime.title ?? "",
					isLoading: entry.runtime.isLoading === true,
					canGoBack: entry.runtime.canGoBack === true,
					canGoForward: entry.runtime.canGoForward === true,
					nativeSelectCompatibility: entry.runtime.nativeSelectCompatibility === true,
					nativeSelectCompatibilityError: entry.runtime.nativeSelectCompatibilityError ?? "",
					devtools: entry.runtime.devtoolsOpen === true,
					tabs: entry.runtime.tabs ?? [],
					viewport: entry.runtime.viewportState ?? null,
					problems: entry.runtime.problemCounts ?? {
						errors: 0,
						warnings: 0
					},
					agentActive: entry.runtime.agentActive === true,
					chromePid: entry.runtime.chromePid ?? null,
					handbacks: entry.handbacks,
					dialog: entry.runtime.dialog ?? null
				}))
			};
		},
		closeScope(id) {
			const entry = scopes.get(id);
			if (!entry) return Promise.reject(new PhraseError("error.alreadyClosed"));
			return Promise.all([removeScope(entry), selectLatest()]);
		},
		openScope(context, expectedGeneration, access) {
			return enqueue(async () => {
				if (closed) throw new Error("Browser manager is closed");
				requireDockAccess(access);
				requireGeneration(expectedGeneration);
				const entry = await ensureScope(context);
				touch(entry);
				if (selectedScopeId === entry.id) return;
				if (surfaceSize) await entry.runtime.surfaceResize(surfaceSize);
				requireDockAccess(access);
				select(entry);
				notice = null;
			});
		},
		selectScope(id, expectedGeneration, access) {
			return enqueue(async () => {
				requireDockAccess(access);
				requireGeneration(expectedGeneration);
				const entry = scopes.get(id);
				if (!entry) throw new PhraseError("error.scopeGone");
				if (surfaceSize) await entry.runtime.surfaceResize(surfaceSize);
				requireDockAccess(access);
				requireGeneration(expectedGeneration);
				select(entry);
				touch(entry);
				notice = null;
			});
		},
		navigate(url, expectedGeneration, access) {
			return dockCommand("navigate", { url }, expectedGeneration, access);
		},
		reload(expectedGeneration, access) {
			return dockCommand("reload", {}, expectedGeneration, access);
		},
		back(expectedGeneration, access) {
			return dockCommand("back", {}, expectedGeneration, access);
		},
		forward(expectedGeneration, access) {
			return dockCommand("forward", {}, expectedGeneration, access);
		},
		stop(expectedGeneration, access) {
			return dockCommand("stop", {}, expectedGeneration, access);
		},
		newTab(expectedGeneration, access) {
			return dockCommand("tab-new", {}, expectedGeneration, access);
		},
		selectTab(tabId, expectedGeneration, access) {
			return dockCommand("tab-select", { tabId }, expectedGeneration, access);
		},
		closeTab(tabId, expectedGeneration, access) {
			return dockCommand("tab-close", { tabId }, expectedGeneration, access);
		},
		setDevTools(open, expectedGeneration, access) {
			const colorScheme = viewerTheme ? viewerTheme.dark ? "dark" : "light" : null;
			return dockCommand("devtools", {
				open,
				colorScheme
			}, expectedGeneration, access);
		},
		setViewport({ mode, width, height, mobile }, expectedGeneration, access) {
			return enqueue(async () => {
				requireDockAccess(access);
				requireGeneration(expectedGeneration);
				const entry = requireSelected();
				touch(entry);
				await entry.runtime.configureViewport({
					mode,
					source: "viewer",
					width,
					height,
					mobile
				});
			});
		},
		answerDialog(accept, promptText, expectedGeneration, access) {
			requireDockAccess(access);
			requireGeneration(expectedGeneration);
			const entry = requireSelected();
			touch(entry);
			return entry.runtime.answerDialog(accept, promptText);
		},
		setViewerTheme(theme) {
			viewerTheme = theme;
		},
		setDevicePixelRatio(ratio) {
			return enqueue(async () => {
				if (ratio === devicePixelRatio) return;
				const measuredWithoutRatio = devicePixelRatio === null;
				devicePixelRatio = ratio;
				if (!measuredWithoutRatio || !surfaceViewport) return;
				surfaceSize = {
					...cssSize(surfaceViewport, ratio),
					scale: ratio
				};
				const entry = selected();
				if (entry) await entry.runtime.surfaceResize(surfaceSize);
			});
		},
		setNativeSelectCompatibility(enabled, expectedGeneration, access) {
			return enqueue(async () => {
				requireDockAccess(access);
				requireGeneration(expectedGeneration);
				const entry = requireNoDialog(requireSelected());
				touch(entry);
				const previous = entry.runtime.nativeSelectCompatibility === true;
				await entry.runtime.setNativeSelectCompatibility(enabled);
				try {
					requireDockAccess(access);
					requireGeneration(expectedGeneration);
				} catch (error) {
					await entry.runtime.setNativeSelectCompatibility(previous);
					throw error;
				}
			});
		},
		async surfaceFrame({ after, wait, signal }) {
			const entry = selected();
			if (closed) return null;
			signal?.throwIfAborted();
			if (!entry) {
				if (wait === 0) return null;
				return new Promise((resolve, reject) => {
					const waiter = {
						signal,
						resolve,
						reject,
						timer: null,
						onAbort: null
					};
					waiter.onAbort = () => finishSelectionWaiter(waiter, signal.reason ?? new DOMException("Frame request cancelled", "AbortError"));
					waiter.timer = setTimeout(() => finishSelectionWaiter(waiter), wait);
					waiter.timer.unref?.();
					signal?.addEventListener("abort", waiter.onAbort, { once: true });
					selectionWaiters.add(waiter);
					if (signal?.aborted) waiter.onAbort();
				});
			}
			touch(entry);
			const generation = viewGeneration;
			const current = frameState?.scopeId === entry.id ? frameState : null;
			if (current?.frame && current.sequence > after) return current.frame;
			const switchController = new AbortController();
			frameControllers.add(switchController);
			const combinedSignal = signal ? AbortSignal.any([signal, switchController.signal]) : switchController.signal;
			let frame;
			try {
				frame = await entry.runtime.surfaceFrame({
					after: current?.sourceSequence ?? 0,
					wait,
					signal: combinedSignal
				});
			} catch (error) {
				if (switchController.signal.aborted) return null;
				throw error;
			} finally {
				frameControllers.delete(switchController);
			}
			if (!frame || selectedScopeId !== entry.id || viewGeneration !== generation) return null;
			const published = frameState?.scopeId === entry.id ? frameState : null;
			if (published && frame.sequence <= published.sourceSequence) return null;
			observeView();
			frameSequence = Math.max(frameSequence + 1, after + 1);
			const wrapped = {
				...frame,
				sequence: frameSequence
			};
			frameState = {
				scopeId: entry.id,
				sourceSequence: frame.sequence,
				sequence: frameSequence,
				frame: wrapped
			};
			return wrapped;
		},
		surfaceInput(events, { viewer = null, frameSeq = null } = {}) {
			controller = "user";
			if (viewer) controllingViewer = viewer;
			return enqueue(async () => {
				const entry = requireSelected();
				if (shownEarlierView(frameSeq)) throw new Error("The browser view changed before this input arrived");
				touch(entry);
				const { runtime } = entry;
				await runtime.surfaceControl("user");
				return runtime.surfaceInput(events, viewerTheme);
			});
		},
		typeText(events, expectedGeneration, access = {}) {
			return enqueue(async () => {
				if (controller !== "user" || !access.viewer || access.viewer !== controllingViewer) throw new PhraseError("error.tapToType");
				requireDockAccess(access);
				requireGeneration(expectedGeneration);
				const entry = requireSelected();
				touch(entry);
				await entry.runtime.surfaceInput(events, viewerTheme);
			});
		},
		surfaceControl(nextController, viewer = null) {
			return enqueue(() => {
				if (controller === "user" && nextController !== "user") {
					const entry = selected();
					if (entry) entry.handbacks += 1;
				}
				controller = nextController;
				controllingViewer = nextController === "user" ? viewer ?? controllingViewer : null;
				return selected()?.runtime.surfaceControl(nextController);
			});
		},
		surfaceResize(size) {
			return enqueue(() => {
				surfaceViewport = size;
				surfaceSize = {
					...cssSize(size, devicePixelRatio ?? 1),
					scale: devicePixelRatio ?? 1
				};
				return requireSelected().runtime.surfaceResize(surfaceSize);
			});
		},
		inspectorStart() {
			return requireNoDialog(requireInspectable(), new InspectorError("DIALOG_OPEN")).runtime.inspectorStart();
		},
		inspectorEvents(captureId, after) {
			return requireInspectable().runtime.inspector.events(captureId, after);
		},
		inspectorClear(captureId, scope) {
			requireInspectable().runtime.inspector.clear(captureId, scope);
		},
		inspectorStop(captureId) {
			selected()?.runtime.inspector.stop(captureId);
		},
		inspectorEvaluate(captureId, expression) {
			const entry = requireNoDialog(requireInspectable(), new InspectorError("DIALOG_OPEN"));
			if (controller === "agent") throw new InspectorError("AGENT_ACTIVE");
			return entry.runtime.inspector.evaluate(captureId, expression);
		},
		inspectorRequest(captureId, entryId, includeBody) {
			return requireInspectable().runtime.inspector.request(captureId, entryId, includeBody);
		},
		surfaceClipboard() {
			return enqueue(() => {
				const { runtime } = requireSelected();
				return runtime.dialog ? null : runtime.surfaceClipboard();
			});
		},
		close() {
			if (closed) return operationQueue;
			closed = true;
			if (sweepTimer) clearTimer(sweepTimer);
			sweepTimer = null;
			for (const pending of frameControllers) pending.abort();
			for (const waiter of selectionWaiters) finishSelectionWaiter(waiter);
			const closing = Promise.allSettled(Array.from(scopes.values(), (entry) => entry.runtime.close()));
			return enqueue(async () => {
				await closing;
				scopes.clear();
				selectedScopeId = null;
				frameState = null;
			});
		}
	};
};
// src/page-scripts.js
var MAX_TEXT_CHARS = 6e3;
var MAX_ELEMENTS = 120;
var HELPERS = `
  var MAX_ELEMENTS = ${MAX_ELEMENTS};
  var MAX_LABEL_CHARS = 80;
  var MAX_OPTION_COUNT = 32;
  var visible = function (element) {
    var rect = element.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return false;
    var style = window.getComputedStyle(element);
    return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) !== 0;
  };
  var label = function (element) {
    var aria = element.getAttribute('aria-label');
    if (aria) return aria.trim();
    var text = (element.innerText || element.textContent || '').replace(/\\s+/g, ' ').trim();
    if (text) return text.slice(0, MAX_LABEL_CHARS);
    var value = element.getAttribute('value');
    if (value) return String(value).slice(0, MAX_LABEL_CHARS);
    var placeholder = element.getAttribute('placeholder');
    return placeholder ? placeholder.trim().slice(0, MAX_LABEL_CHARS) : '';
  };
  var boundedText = function (value) {
    var text = String(value);
    if (text.length <= MAX_LABEL_CHARS) return { value: text, truncated: false };
    var end = MAX_LABEL_CHARS;
    var last = text.charCodeAt(end - 1);
    if (last >= 0xD800 && last <= 0xDBFF) end -= 1;
    return { value: text.slice(0, end), truncated: true };
  };
  // An explicit label attribute is used verbatim; option text is collapsed like the select shows it.
  var selectOptionLabel = function (option) {
    var explicit = option.getAttribute('label');
    if (explicit !== null) return explicit;
    return String(option.textContent || '').replace(/\\s+/g, ' ').trim();
  };
  var isOptionDisabled = function (element) {
    if (element.disabled === true) return true;
    if (typeof element.matches === 'function' && element.matches(':disabled')) return true;
    for (var parent = element.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'OPTGROUP' && parent.disabled === true) return true;
    }
    return false;
  };
  var unique = function (selector) {
    try { return document.querySelectorAll(selector).length === 1; } catch { return false; }
  };
  // The one element a selector names. An action fails on several as on none,
  // since the first of several can be another element than the agent meant.
  var only = function (selector) {
    var found;
    try { found = document.querySelectorAll(selector); }
    catch { return { error: 'Invalid selector: ' + selector }; }
    if (found.length === 0) return { error: 'No element matches ' + selector };
    if (found.length > 1) {
      return { error: found.length + ' elements match ' + selector + '; name one, as with its selector from browser.snapshot' };
    }
    return { element: found[0] };
  };
  // A selector that matches the element and no other: its id or a naming
  // attribute, or else the path of tags up from it, as far as it takes to name
  // it alone, to an ancestor with an id of its own, or to the root.
  var cssPath = function (element) {
    var tag = element.tagName.toLowerCase();
    if (element.id) {
      var byId = '#' + CSS.escape(element.id);
      if (unique(byId)) return byId;
    }
    var attrs = ['data-testid', 'data-test-id', 'data-test', 'name', 'aria-label'];
    for (var a = 0; a < attrs.length; a += 1) {
      var raw = element.getAttribute(attrs[a]);
      if (!raw || String(raw).indexOf('"') !== -1) continue;
      var byAttr = tag + '[' + attrs[a] + '="' + String(raw) + '"]';
      if (unique(byAttr)) return byAttr;
    }
    var parts = [];
    for (var node = element; node && node.nodeType === 1; node = node.parentElement) {
      if (node !== element && node.id && unique('#' + CSS.escape(node.id))) {
        parts.unshift('#' + CSS.escape(node.id));
        break;
      }
      var part = node.tagName.toLowerCase();
      var parent = node.parentElement;
      if (parent) {
        var siblings = Array.prototype.filter.call(parent.children, function (child) {
          return child.tagName === node.tagName;
        });
        if (siblings.length > 1) part += ':nth-of-type(' + (siblings.indexOf(node) + 1) + ')';
      }
      parts.unshift(part);
      if (unique(parts.join(' > '))) break;
    }
    return parts.join(' > ');
  };
  var accessibleName = function (element) {
    var aria = element.getAttribute('aria-label');
    if (aria && aria.trim()) return aria.trim();
    var labelled = element.getAttribute('aria-labelledby');
    if (labelled) {
      var source = document.getElementById(labelled.split(/\\s+/)[0]);
      if (source && (source.innerText || '').trim()) return source.innerText.trim();
    }
    var named = element.getAttribute('title') || element.getAttribute('alt');
    if (named && named.trim()) return named.trim();
    var text = (element.innerText || element.textContent || '').replace(/\\s+/g, ' ').trim();
    return text || String(element.getAttribute('value') || '').trim();
  };
  // The service clicks with real input where an element shows, so it waits
  // for the element to stop moving. A hidden tab paints no frames; the timer
  // stands in for them.
  var stopsMoving = async function (element) {
    var box = function () { var r = element.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].join(); };
    var previous = box();
    for (var attempt = 0; attempt < 10; attempt += 1) {
      await new Promise(function (resolve) { requestAnimationFrame(function () { resolve(); }); setTimeout(resolve, 50); });
      var current = box();
      if (current === previous) return true;
      previous = current;
    }
    return false;
  };
  var findByText = function (needle) {
    var wanted = String(needle).replace(/\\s+/g, ' ').trim().toLowerCase();
    var nodes = document.querySelectorAll('a, button, [role="button"], [role="link"], input[type="submit"], input[type="button"], summary, label');
    var partial = null;
    for (var i = 0; i < nodes.length; i += 1) {
      var element = nodes[i];
      if (!visible(element)) continue;
      var text = label(element).toLowerCase();
      if (text === wanted) return element;
      if (!partial && text.indexOf(wanted) !== -1) partial = element;
    }
    return partial;
  };
`;
var wrapPageScript = (body) => `(() => {\n${HELPERS}\n${body}\n})()`;
var buildSnapshotScript = ({ selector } = {}, { maxText = MAX_TEXT_CHARS, maxElements = MAX_ELEMENTS } = {}) => wrapPageScript(`
  MAX_ELEMENTS = ${maxElements};
  var scopeSelector = ${JSON.stringify(selector ?? "")};
  var root = document;
  if (scopeSelector) {
    try { root = document.querySelector(scopeSelector); }
    catch { return { ok: false, error: 'Invalid selector: ' + scopeSelector }; }
    if (!root) return { ok: false, error: 'No element matches ' + scopeSelector };
  }
  var interactive = root.querySelectorAll('a[href], button, input, select, textarea, [role="button"], [role="link"], [role="tab"], [contenteditable="true"]');
  var elements = [];
  var visibleTotal = 0;
  for (var i = 0; i < interactive.length; i += 1) {
    var element = interactive[i];
    if (!visible(element)) continue;
    visibleTotal += 1;
    if (elements.length >= MAX_ELEMENTS) continue;
    var rect = element.getBoundingClientRect();
    var entry = {
      selector: cssPath(element), tag: element.tagName.toLowerCase(),
      bounds: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) }
    };
    if (rect.bottom > 0 && rect.top < window.innerHeight) entry.inViewport = true;
    var type = element.getAttribute('type'); if (type) entry.type = type;
    var role = element.getAttribute('role'); if (role) entry.role = role;
    var text = label(element); if (text) entry.label = text;
    if (element.disabled === true) entry.disabled = true;
    if (element.tagName === 'SELECT') {
      entry.multiple = element.multiple === true;
      entry.options = [];
      for (var o = 0; o < element.options.length && o < MAX_OPTION_COUNT; o += 1) {
        var option = element.options[o];
        var optionLabel = boundedText(selectOptionLabel(option));
        var optionValue = boundedText(option.value);
        if (optionLabel.truncated || optionValue.truncated) entry.optionsTruncated = true;
        entry.options.push({
          label: optionLabel.value, value: optionValue.value,
          selected: option.selected === true, disabled: isOptionDisabled(option)
        });
      }
      if (element.options.length > MAX_OPTION_COUNT) entry.optionsTruncated = true;
    }
    if (!accessibleName(element)) entry.missingAccessibleName = true;
    elements.push(entry);
  }
  var textRoot = root === document ? document.body : root;
  var raw = textRoot ? (textRoot.innerText || textRoot.textContent || '') : '';
  var text = raw.replace(/\\n{3,}/g, '\\n\\n').trim();
  var result = {
    ok: true, url: String(location.href), title: String(document.title || ''),
    scope: scopeSelector || 'document', scrollY: Math.round(window.scrollY),
    maxScrollY: Math.max(0, Math.round(document.documentElement.scrollHeight - window.innerHeight)),
    text: text.slice(0, ${maxText}), elements: elements
  };
  if (text.length > ${maxText}) { result.textTruncated = true; result.textTotalChars = text.length; }
  if (visibleTotal > elements.length) { result.elementsTruncated = true; result.interactiveElementsOnPage = visibleTotal; }
  return result;
`);
var buildClickScript = ({ selector, text }) => wrapPageScript(`
  var selector = ${JSON.stringify(selector ?? "")};
  var labelText = ${JSON.stringify(text ?? "")};
  var target = null;
  if (selector) {
    var named = only(selector);
    if (named.error) return { ok: false, error: named.error };
    target = named.element;
  } else {
    target = findByText(labelText);
    if (!target) return { ok: false, error: 'No clickable element has the label ' + labelText };
  }
  if (target.disabled === true) return { ok: false, error: 'Element is disabled' };
  if (target instanceof HTMLSelectElement) return { ok: false, error: 'Use browser.select to choose an option of a native select' };
  target.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  return (async function () {
    if (!(await stopsMoving(target))) return { ok: false, error: 'The element is still moving' };
    var rect = target.getBoundingClientRect();
    var left = Math.max(rect.left, 0), right = Math.min(rect.right, innerWidth);
    var top = Math.max(rect.top, 0), bottom = Math.min(rect.bottom, innerHeight);
    if (right <= left || bottom <= top || getComputedStyle(target).visibility === 'hidden') {
      return { ok: false, error: 'The element is not visible' };
    }
    var x = (left + right) / 2, y = (top + bottom) / 2;
    var hit = document.elementFromPoint(x, y);
    var hitLabel = hit && hit.closest('label');
    if (!hit || !(hit === target || target.contains(hit) || (hitLabel && hitLabel.control === target))) {
      var cover = hit ? cssPath(hit) + (label(hit) ? ' ("' + label(hit) + '")' : '') : 'something outside the page';
      return { ok: false, error: 'The element is covered by ' + cover + '. Close or move what covers it, then click again.' };
    }
    return { ok: true, x: x, y: y, clicked: selector || cssPath(target), label: label(target), url: String(location.href) };
  })();
`);
var FRAME_POINT_FUNCTION = `function (x, y, prefix) {
${HELPERS}
  var owner = this;
  return (async function () {
    // The frame's element moves on its own page too, as in a modal sliding in or a smooth scroll.
    if (!(await stopsMoving(owner))) return { ok: false, error: 'The element is still moving' };
    var rect = owner.getBoundingClientRect();
    var style = getComputedStyle(owner);
    var px = rect.left + owner.clientLeft + parseFloat(style.paddingLeft) + x;
    var py = rect.top + owner.clientTop + parseFloat(style.paddingTop) + y;
    if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) {
      return { ok: false, error: 'The element is not visible' };
    }
    // A frame in a shadow tree shows as the tree's host: look inside open trees.
    var hit = document.elementFromPoint(px, py);
    while (hit && hit !== owner && hit.shadowRoot) {
      var inner = hit.shadowRoot.elementFromPoint(px, py);
      if (!inner || inner === hit) break;
      hit = inner;
    }
    // shortcut: a closed tree's host stands for the frame in it, so something else in that tree covering the frame goes unseen; ask DOM.getNodeForLocation if that matters.
    for (var host = owner.getRootNode().host; host && hit !== owner; host = host.getRootNode().host) {
      if (hit === host) hit = owner;
    }
    if (hit !== owner) {
      var cover = hit ? prefix + cssPath(hit) + (label(hit) ? ' ("' + label(hit) + '")' : '') : 'something outside the page';
      return { ok: false, error: 'The element is covered by ' + cover + '. Close or move what covers it, then click again.' };
    }
    return { ok: true, x: px, y: py };
  })();
}`;
var buildHasLabelScript = ({ text }) => wrapPageScript(`
  return { ok: true, found: Boolean(findByText(${JSON.stringify(text ?? "")})) };
`);
var buildTypeScript = ({ selector, value, submit }) => wrapPageScript(`
  var selector = ${JSON.stringify(selector)};
  var value = ${JSON.stringify(value)};
  var named = only(selector);
  if (named.error) return { ok: false, error: named.error };
  var target = named.element;
  var editable = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;
  if (!editable) return { ok: false, error: selector + ' is not a text field' };
  if (target.disabled === true || target.readOnly === true) return { ok: false, error: 'Field is not editable' };
  target.scrollIntoView({ block: 'center' }); target.focus();
  if (target.isContentEditable) target.textContent = value;
  else {
    var prototype = target.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    var setter = Object.getOwnPropertyDescriptor(prototype, 'value');
    if (setter && setter.set) setter.set.call(target, value); else target.value = value;
  }
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.dispatchEvent(new Event('change', { bubbles: true }));
  if (${submit ? "true" : "false"}) {
    var event = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true };
    target.dispatchEvent(new KeyboardEvent('keydown', event));
    target.dispatchEvent(new KeyboardEvent('keyup', event));
    if (target.form && typeof target.form.requestSubmit === 'function') target.form.requestSubmit();
  }
  return { ok: true, selector: selector, url: String(location.href) };
`);
var buildSelectScript = ({ selector, label, value }) => {
	const byLabel = typeof label === "string";
	const criterion = byLabel === (typeof value === "string") ? "" : byLabel ? "label" : "value";
	return wrapPageScript(`
  var selector = ${JSON.stringify(selector ?? "")};
  var criterion = ${JSON.stringify(criterion)};
  var wanted = ${JSON.stringify(byLabel ? label : value ?? "")};
  if (!criterion) return { ok: false, error: 'browser.select requires exactly one of label or value' };
  var named = only(selector);
  if (named.error) return { ok: false, error: named.error };
  var target = named.element;
  if (!(target instanceof HTMLSelectElement)) return { ok: false, error: selector + ' is not a native HTML select' };
  if (isOptionDisabled(target)) return { ok: false, error: 'The select ' + selector + ' is disabled' };
  if (target.multiple) return { ok: false, error: 'Multiple selects are not supported for browser.select' };
  var matches = [];
  for (var i = 0; i < target.options.length; i += 1) {
    var option = target.options[i];
    if ((criterion === 'label' ? selectOptionLabel(option) : String(option.value)) === wanted) matches.push(option);
  }
  if (matches.length === 0) return { ok: false, error: 'No option in ' + selector + ' has the exact ' + criterion + ' ' + wanted };
  if (matches.length > 1) return { ok: false, error: 'More than one option in ' + selector + ' has the exact ' + criterion + ' ' + wanted };
  var match = matches[0];
  if (isOptionDisabled(match)) return { ok: false, error: 'The matching option in ' + selector + ' is disabled' };
  target.scrollIntoView({ block: 'center' });
  for (var j = 0; j < target.options.length; j += 1) target.options[j].selected = target.options[j] === match;
  if (target.selectedOptions.length !== 1 || target.selectedOptions[0] !== match || target.value !== match.value) {
    return { ok: false, error: 'The option in ' + selector + ' could not be selected' };
  }
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.dispatchEvent(new Event('change', { bubbles: true }));
  return { ok: true, selector: selector, label: selectOptionLabel(match), value: String(target.value), url: String(location.href) };
`);
};
// src/page-scripts-more.js
var INSPECTED_STYLE_PROPERTIES = [
	"color",
	"background-color",
	"background-image",
	"opacity",
	"font-family",
	"font-size",
	"font-weight",
	"line-height",
	"letter-spacing",
	"text-align",
	"border-radius",
	"border-width",
	"border-style",
	"border-color",
	"box-shadow",
	"display",
	"position",
	"width",
	"height",
	"padding",
	"margin",
	"gap",
	"flex-direction",
	"justify-content",
	"align-items",
	"z-index",
	"overflow",
	"visibility"
];
var buildScrollScript = ({ selector, direction }) => wrapPageScript(`
  var selector = ${JSON.stringify(selector ?? "")};
  var direction = ${JSON.stringify(direction ?? "")};
  var settle = function (extra) {
    return new Promise(function (resolve) {
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        var maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        var current = Math.round(window.scrollY);
        resolve(Object.assign({
          ok: true, scrollY: current, maxScrollY: Math.round(maximum),
          atTop: current <= 1, atBottom: current >= maximum - 1
        }, extra));
      }); });
    });
  };
  if (selector) {
    var target = null;
    try { target = document.querySelector(selector); }
    catch { return { ok: false, error: 'Invalid selector: ' + selector }; }
    if (!target) return { ok: false, error: 'No element matches ' + selector };
    target.scrollIntoView({ block: 'center', behavior: 'instant' });
    return settle({ scrolledTo: cssPath(target) });
  }
  var page = Math.round(window.innerHeight * 0.85);
  var bottom = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  if (direction === 'down') window.scrollTo({ top: window.scrollY + page, behavior: 'instant' });
  else if (direction === 'up') window.scrollTo({ top: window.scrollY - page, behavior: 'instant' });
  else if (direction === 'top') window.scrollTo({ top: 0, behavior: 'instant' });
  else if (direction === 'bottom') window.scrollTo({ top: bottom, behavior: 'instant' });
  else return { ok: false, error: 'Unknown scroll direction: ' + direction };
  return settle({ direction: direction });
`);
var buildQuietScript = ({ quietMs, maxMs }) => wrapPageScript(`
  var quietMs = ${JSON.stringify(quietMs)};
  var maxMs = ${JSON.stringify(maxMs)};
  return new Promise(function (resolve) {
    var startedAt = performance.now();
    var lastChange = startedAt;
    var bump = function () { lastChange = performance.now(); };
    var mutations = new MutationObserver(bump);
    mutations.observe(document, { subtree: true, childList: true, characterData: true });
    var resources = null;
    try {
      resources = new PerformanceObserver(bump);
      resources.observe({ type: 'resource' });
    } catch { resources = null; }
    var animating = function () {
      try {
        if (typeof document.getAnimations !== 'function') return false;
        var list = document.getAnimations();
        for (var i = 0; i < list.length; i += 1) {
          var animation = list[i];
          if (animation.playState !== 'running' && !animation.pending) continue;
          if (animation.timeline && animation.timeline !== document.timeline) continue;
          var timing = animation.effect && animation.effect.getTiming ? animation.effect.getTiming() : null;
          if (timing && timing.iterations === Infinity) continue;
          return true;
        }
      } catch { return false; }
      return false;
    };
    var check = function () {
      var now = performance.now();
      if (animating()) lastChange = now;
      var quiet = now - lastChange >= quietMs;
      if (quiet || now - startedAt >= maxMs) {
        mutations.disconnect();
        if (resources) resources.disconnect();
        resolve({ ok: true, quiet: quiet });
        return;
      }
      setTimeout(check, Math.max(16, Math.min(quietMs - (now - lastChange), maxMs - (now - startedAt))));
    };
    setTimeout(check, quietMs);
  });
`);
var buildInspectScript = ({ selector }) => wrapPageScript(`
  var selector = ${JSON.stringify(selector)};
  var target = null;
  try { target = document.querySelector(selector); }
  catch { return { ok: false, error: 'Invalid selector: ' + selector }; }
  if (!target) return { ok: false, error: 'No element matches ' + selector };
  var computed = window.getComputedStyle(target);
  var styles = {};
  var properties = ${JSON.stringify(INSPECTED_STYLE_PROPERTIES)};
  for (var i = 0; i < properties.length; i += 1) {
    var value = computed.getPropertyValue(properties[i]);
    if (value) styles[properties[i]] = String(value).trim();
  }
  var rect = target.getBoundingClientRect();
  return {
    ok: true, selector: cssPath(target), tag: target.tagName.toLowerCase(), label: label(target),
    bounds: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) },
    inViewport: rect.bottom > 0 && rect.top < window.innerHeight, styles: styles
  };
`);
// src/iframes.js
var WORLD_NAME = "openchamber-agent-frames";
var FRAME_KEY_LENGTH = 8;
var MAX_FRAME_DEPTH = 6;
var FRAME_SELECTOR = /^frame:([0-9A-F]{4,32})(?:\s*>>\s*([\s\S]+))?$/i;
var frameKey = (frameId) => String(frameId).slice(0, FRAME_KEY_LENGTH).toUpperCase();
var frameSelector = (key, selector) => selector ? `frame:${key} >> ${selector}` : `frame:${key}`;
var parseFrameSelector = (selector) => {
	const match = typeof selector === "string" ? FRAME_SELECTOR.exec(selector.trim()) : null;
	return match ? {
		key: match[1].toUpperCase(),
		selector: (match[2] ?? "").trim()
	} : null;
};
var attachedSessions = /* @__PURE__ */ new WeakMap();
var sessionsOf = (cdp) => {
	let sessions = attachedSessions.get(cdp);
	if (!sessions) {
		sessions = /* @__PURE__ */ new Map();
		attachedSessions.set(cdp, sessions);
	}
	return sessions;
};
var attachFrameTarget = async (cdp, targetId) => {
	const sessions = sessionsOf(cdp);
	const known = sessions.get(targetId);
	if (known) try {
		await cdp.sendSession(known, "Runtime.evaluate", {
			expression: "0",
			returnByValue: true
		});
		return known;
	} catch {
		sessions.delete(targetId);
	}
	const sessionId = await cdp.attach(targetId);
	sessions.set(targetId, sessionId);
	return sessionId;
};
var walkTree = (node, visit, depth = 0) => {
	if (!node?.frame || depth > MAX_FRAME_DEPTH) return;
	visit(node.frame, depth);
	for (const child of node.childFrames ?? []) walkTree(child, visit, depth + 1);
};
var listFrames = async (page) => {
	const frames = [];
	const seen = /* @__PURE__ */ new Set();
	let mainFrameId = null;
	const addTree = async (sessionId, parentSessionId) => {
		const { frameTree } = await page.cdp.sendSession(sessionId, "Page.getFrameTree");
		walkTree(frameTree, (frame, depth) => {
			if (!parentSessionId && depth === 0) mainFrameId = frame.id;
			if (depth === 0 && !parentSessionId || seen.has(frame.id)) return;
			seen.add(frame.id);
			frames.push({
				id: frame.id,
				key: frameKey(frame.id),
				url: String(frame.url ?? ""),
				sessionId,
				parentId: frame.parentId ?? null,
				parentSessionId: depth === 0 ? parentSessionId : sessionId
			});
		});
	};
	await addTree(page.sessionId, null);
	let targets = [];
	try {
		targets = (await page.cdp.send("Target.getTargets")).targetInfos ?? [];
		const live = new Set(targets.map((info) => info.targetId));
		const sessions = sessionsOf(page.cdp);
		for (const targetId of sessions.keys()) if (!live.has(targetId)) sessions.delete(targetId);
	} catch {}
	const iframes = targets.filter((info) => info.type === "iframe");
	const owners = [page.targetId];
	const ownerSessions = /* @__PURE__ */ new Map([[page.targetId, page.sessionId]]);
	for (let index = 0; index < owners.length; index += 1) for (const info of iframes.filter((candidate) => candidate.parentId === owners[index])) {
		if (owners.includes(info.targetId)) continue;
		try {
			const sessionId = await attachFrameTarget(page.cdp, info.targetId);
			await addTree(sessionId, ownerSessions.get(owners[index]));
			owners.push(info.targetId);
			ownerSessions.set(info.targetId, sessionId);
		} catch {}
	}
	const byId = new Map(frames.map((frame) => [frame.id, frame]));
	for (const frame of frames) {
		frame.parent = byId.get(frame.parentId) ?? null;
		frame.parentIsPage = frame.parentId === mainFrameId;
	}
	return frames;
};
var findFrame = async (page, key) => {
	const matches = (await listFrames(page)).filter((frame) => frame.key.startsWith(key) || frame.id.toUpperCase().startsWith(key));
	if (matches.length === 0) throw new Error(`No frame ${key} on this page any more; take a new browser.snapshot`);
	if (matches.length > 1) throw new Error(`More than one frame starts with ${key}; use more of its id`);
	return matches[0];
};
var clickPoint = async (page, frame, x, y) => {
	let point = {
		x,
		y
	};
	let input = null;
	for (let current = frame; current; current = current.parent) {
		if (!input && current.parentSessionId !== frame.sessionId) input = {
			sessionId: frame.sessionId,
			...point
		};
		point = await pointInParent(page, current, point);
		if (current.parentIsPage) return input ?? {
			sessionId: page.sessionId,
			...point
		};
	}
	throw new Error(`No frame ${frame.key} on this page any more; take a new browser.snapshot`);
};
var pointInParent = async (page, frame, point) => {
	const send = (method, params) => page.cdp.sendSession(frame.parentSessionId, method, params);
	const { backendNodeId } = await send("DOM.getFrameOwner", { frameId: frame.id });
	const { executionContextId } = await send("Page.createIsolatedWorld", {
		frameId: frame.parentId,
		worldName: WORLD_NAME
	});
	const { object } = await send("DOM.resolveNode", {
		backendNodeId,
		executionContextId
	});
	const response = await send("Runtime.callFunctionOn", {
		objectId: object.objectId,
		functionDeclaration: FRAME_POINT_FUNCTION,
		arguments: [
			{ value: point.x },
			{ value: point.y },
			{ value: frame.parent ? `${frameSelector(frame.parent.key)} >> ` : "" }
		],
		returnByValue: true,
		awaitPromise: true
	});
	send("Runtime.releaseObject", { objectId: object.objectId }).catch(() => {});
	const result = response.result?.value;
	if (response.exceptionDetails || !result) throw new Error("The frame's place on the page is unknown");
	if (result.ok !== true) throw new Error(result.error);
	return {
		x: result.x,
		y: result.y
	};
};
var evaluateInFrame = async (page, frame, expression) => {
	const world = await page.cdp.sendSession(frame.sessionId, "Page.createIsolatedWorld", {
		frameId: frame.id,
		worldName: WORLD_NAME
	});
	const response = await page.cdp.sendSession(frame.sessionId, "Runtime.evaluate", {
		expression,
		contextId: world.executionContextId,
		returnByValue: true,
		awaitPromise: true
	});
	if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text || "Frame script failed");
	return response.result?.value ?? null;
};
// src/browser-actions.js
var OPEN_SETTLE_MS = 3e4;
var QUIET_MS = 500;
var OPEN_QUIET_MAX_MS = 5e3;
var CAPTURE_QUIET_MAX_MS = 3e3;
var withAbort = async (signal, operation) => {
	signal?.throwIfAborted();
	if (!signal) return operation;
	let rejectAbort;
	const aborted = new Promise((resolve, reject) => {
		rejectAbort = reject;
	});
	const onAbort = () => rejectAbort(signal.reason ?? new DOMException("Action cancelled", "AbortError"));
	signal.addEventListener("abort", onAbort, { once: true });
	try {
		return await Promise.race([operation, aborted]);
	} finally {
		signal.removeEventListener("abort", onAbort);
	}
};
var evaluate = async (page, expression, signal) => {
	const response = await withAbort(signal, page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
		expression,
		returnByValue: true,
		awaitPromise: true
	}));
	if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text || "Page script failed");
	return response.result?.value ?? null;
};
var runPageScript = async (page, expression, signal) => {
	const result = await evaluate(page, expression, signal);
	if (!result || typeof result !== "object") throw new Error("The page returned no result");
	if (result.ok !== true) throw new Error(typeof result.error === "string" ? result.error : "Browser action failed");
	const { ok: _ok, ...data } = result;
	return data;
};
var clickAt = async (page, x, y, signal, sessionId = page.sessionId) => {
	for (const [type, buttons] of [
		["mouseMoved", 0],
		["mousePressed", 1],
		["mouseReleased", 0]
	]) await withAbort(signal, page.cdp.sendSession(sessionId, "Input.dispatchMouseEvent", {
		type,
		x,
		y,
		button: type === "mouseMoved" ? "none" : "left",
		buttons,
		clickCount: 1
	}));
};
var clickLocated = async (page, { frame, data }, signal) => {
	const { x, y, ...rest } = data;
	if (!frame) {
		await clickAt(page, x, y, signal);
		return rest;
	}
	const point = await withAbort(signal, clickPoint(page, frame, x, y));
	await clickAt(page, point.x, point.y, signal, point.sessionId);
	return inFrame(frame, rest);
};
var runFrameScript = async (page, frame, expression, signal) => {
	const result = await withAbort(signal, evaluateInFrame(page, frame, expression));
	if (!result || typeof result !== "object") throw new Error("The frame returned no result");
	if (result.ok !== true) throw new Error(typeof result.error === "string" ? result.error : "Browser action failed");
	const { ok: _ok, ...data } = result;
	return data;
};
var SELECTOR_FIELDS = [
	"selector",
	"clicked",
	"scrolledTo"
];
var inFrame = (frame, data) => {
	const result = {
		...data,
		frame: frame.key
	};
	for (const field of SELECTOR_FIELDS) if (typeof result[field] === "string") result[field] = frameSelector(frame.key, result[field]);
	if (Array.isArray(result.elements)) result.elements = result.elements.map((element) => ({
		...element,
		selector: frameSelector(frame.key, element.selector)
	}));
	return result;
};
var snapshotFrames = async (page, signal) => {
	const frames = await withAbort(signal, listFrames(page));
	const results = [];
	for (const frame of frames.slice(0, 12)) {
		signal?.throwIfAborted();
		try {
			const data = await runFrameScript(page, frame, buildSnapshotScript({}, {
				maxText: 0,
				maxElements: 0
			}), signal);
			const elements = data.interactiveElementsOnPage ?? 0;
			const textChars = data.textTotalChars ?? 0;
			if (elements === 0 && textChars === 0) continue;
			results.push({
				selector: frameSelector(frame.key),
				url: frame.url,
				elements,
				textChars
			});
		} catch (error) {
			if (signal?.aborted) throw error;
		}
	}
	return {
		frames: results,
		...frames.length > 12 ? {
			framesTruncated: true,
			framesOnPage: frames.length
		} : {}
	};
};
var locate = async (page, parameters, build, signal, { wholeFrame = false } = {}) => {
	const addressed = parseFrameSelector(parameters.selector);
	if (!addressed) return {
		frame: null,
		data: await runPageScript(page, build(parameters), signal)
	};
	if (!addressed.selector && !wholeFrame) throw new Error(`Name an element in the frame, as in frame:${addressed.key} >> #id, from browser.snapshot of frame:${addressed.key}`);
	const frame = await withAbort(signal, findFrame(page, addressed.key));
	return {
		frame,
		data: await runFrameScript(page, frame, build({
			...parameters,
			selector: addressed.selector || void 0
		}), signal)
	};
};
var runAddressed = async (page, parameters, build, signal, options) => {
	const { frame, data } = await locate(page, parameters, build, signal, options);
	return frame ? inFrame(frame, data) : data;
};
var clickByText = async (page, parameters, signal) => {
	try {
		return {
			frame: null,
			data: await runPageScript(page, buildClickScript(parameters), signal)
		};
	} catch (error) {
		if (signal?.aborted || !/No clickable element has the label/.test(error.message)) throw error;
		const frames = await withAbort(signal, listFrames(page));
		const having = [];
		for (const frame of frames) try {
			if ((await runFrameScript(page, frame, buildHasLabelScript(parameters), signal)).found) having.push(frame);
		} catch (frameError) {
			if (signal?.aborted) throw frameError;
		}
		if (having.length === 1) return {
			frame: having[0],
			data: await runFrameScript(page, having[0], buildClickScript(parameters), signal)
		};
		if (having.length > 1) throw new Error(`${having.length} frames have a clickable element with the label ${parameters.text} (${having.map((frame) => frameSelector(frame.key)).join(", ")}); click it with a selector from browser.snapshot of that frame`, { cause: error });
		throw error;
	}
};
var readPageInfo = async (page, signal) => {
	const value = await evaluate(page, "({ url: String(location.href), title: String(document.title || \"\") })", signal);
	return {
		url: typeof value?.url === "string" ? value.url : "",
		title: typeof value?.title === "string" ? value.title : ""
	};
};
var waitForLoad = (page, timeoutMs, signal) => new Promise((resolve, reject) => {
	let unsubscribe = null;
	const cleanup = () => {
		clearTimeout(timer);
		unsubscribe?.();
		signal?.removeEventListener("abort", onAbort);
	};
	const finish = (settled) => {
		cleanup();
		resolve(settled);
	};
	const onAbort = () => {
		cleanup();
		reject(signal.reason ?? new DOMException("Action cancelled", "AbortError"));
	};
	const timer = setTimeout(() => finish(false), timeoutMs);
	timer.unref?.();
	unsubscribe = page.cdp.onEvent((event) => {
		if (event.sessionId === page.sessionId && event.method === "Page.loadEventFired") finish(true);
	});
	signal?.addEventListener("abort", onAbort, { once: true });
});
var startLoadWait = (page, timeoutMs, signal) => {
	const controller = new AbortController();
	const promise = waitForLoad(page, timeoutMs, signal ? AbortSignal.any([signal, controller.signal]) : controller.signal);
	return {
		promise,
		async cancel() {
			controller.abort(new DOMException("Navigation cancelled", "AbortError"));
			await promise.catch(() => {});
		}
	};
};
var waitForQuiet = async (page, maxMs, signal) => {
	try {
		return (await evaluate(page, buildQuietScript({
			quietMs: QUIET_MS,
			maxMs
		}), signal))?.quiet === true;
	} catch (error) {
		if (signal?.aborted) throw error;
		return false;
	}
};
var navigateHistory = async (page, goingBack, signal) => {
	const history = await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.getNavigationHistory"));
	const currentIndex = typeof history.currentIndex === "number" ? history.currentIndex : -1;
	const nextIndex = goingBack ? currentIndex - 1 : currentIndex + 1;
	const entry = Array.isArray(history.entries) ? history.entries[nextIndex] : null;
	if (!entry) throw new Error(goingBack ? "There is nothing to go back to" : "There is nothing to go forward to");
	const load = startLoadWait(page, 8e3, signal);
	try {
		await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.navigateToHistoryEntry", { entryId: entry.id }));
	} catch (error) {
		await load.cancel();
		throw error;
	}
	const state = await evaluate(page, "({ url: String(location.href), complete: document.readyState === \"complete\" })", signal);
	if (state?.complete === true && state.url === entry.url) await load.cancel();
	else await load.promise;
	return readPageInfo(page, signal);
};
var createBrowserActions = (runtime) => async (action, parameters, signal) => {
	if (parameters?.ref != null) throw new Error("This browser names elements by selector, not by ref: use the element's selector from browser.snapshot");
	if (action === "browser.open") {
		const url = new URL(parameters.url);
		if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Open an absolute http(s) URL");
		const page = await runtime.agentOpenPage(parameters.tabId);
		if (parameters.viewport) await runtime.applyAgentViewport(parameters.viewport);
		runtime.clearConsoleProblems(page.targetId);
		const load = startLoadWait(page, OPEN_SETTLE_MS, signal);
		let navigation;
		try {
			navigation = await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.navigate", { url: url.href }));
			if (navigation.errorText) throw new Error(`Navigation failed: ${navigation.errorText}`);
		} catch (error) {
			await load.cancel();
			throw error;
		}
		const settled = await load.promise && await waitForQuiet(page, OPEN_QUIET_MAX_MS, signal);
		const info = await readPageInfo(page, signal);
		const signIn = runtime.consoleProblems(page.targetId).filter((problem) => problem.source === "http-auth");
		return {
			...info,
			opened: true,
			settled,
			viewport: viewportSummary(runtime.viewport),
			tabId: page.targetId,
			...signIn.length > 0 ? { consoleProblems: signIn } : {}
		};
	}
	if (action === "browser.close") return {
		closed: true,
		tabId: await runtime.agentCloseTab(parameters.tabId)
	};
	const page = await runtime.agentPage(parameters.tabId);
	if (action === "browser.snapshot") {
		const scoped = Boolean(parameters.selector);
		const data = await runAddressed(page, parameters, buildSnapshotScript, signal, { wholeFrame: true });
		const frames = scoped ? {} : await snapshotFrames(page, signal);
		const problems = runtime.consoleProblems(page.targetId);
		return {
			...data,
			...frames.frames?.length > 0 ? frames : {},
			viewport: viewportSummary(runtime.viewport),
			...problems.length > 0 ? { consoleProblems: problems } : {},
			tabs: runtime.tabs.map(({ id, title, url, active }) => ({
				id,
				title,
				url,
				active
			}))
		};
	}
	if (action === "browser.click") {
		if (!parameters.selector && !String(parameters.text ?? "").trim()) throw new Error("Name the element to click: its selector from browser.snapshot, or the label of a link or button as text");
		return clickLocated(page, parameters.selector ? await locate(page, parameters, buildClickScript, signal) : await clickByText(page, parameters, signal), signal);
	}
	if (action === "browser.type") return runAddressed(page, parameters, buildTypeScript, signal);
	if (action === "browser.select") return runAddressed(page, parameters, buildSelectScript, signal);
	if (action === "browser.scroll") return runAddressed(page, parameters, buildScrollScript, signal);
	if (action === "browser.inspect") return runAddressed(page, parameters, buildInspectScript, signal);
	if (action === "browser.back") return navigateHistory(page, true, signal);
	if (action === "browser.forward") return navigateHistory(page, false, signal);
	if (action === "browser.resize") {
		await runtime.applyAgentViewport(parameters.viewport);
		return { viewport: viewportSummary(runtime.viewport) };
	}
	if (action === "browser.capture") {
		await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.enable"));
		await waitForQuiet(page, CAPTURE_QUIET_MAX_MS, signal);
		const metrics = await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.getLayoutMetrics"));
		const visible = metrics.cssVisualViewport;
		const clip = runtime.scale > 1 && visible ? {
			x: visible.pageX,
			y: visible.pageY,
			width: visible.clientWidth,
			height: visible.clientHeight,
			scale: (visible.scale ?? 1) / runtime.scale
		} : void 0;
		const capture = await withAbort(signal, page.cdp.sendSession(page.sessionId, "Page.captureScreenshot", {
			format: "png",
			...clip ? { clip } : {}
		}));
		const info = await readPageInfo(page, signal);
		const viewport = metrics.cssLayoutViewport ?? metrics.layoutViewport;
		return {
			base64: typeof capture.data === "string" ? capture.data : "",
			mime: "image/png",
			width: Math.round(viewport?.clientWidth ?? runtime.viewport?.width ?? 0),
			height: Math.round(viewport?.clientHeight ?? runtime.viewport?.height ?? 0),
			...info,
			viewport: viewportSummary(runtime.viewport)
		};
	}
	throw new Error(`Unsupported browser action: ${action}`);
};
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/constants.js
var require_constants = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var BINARY_TYPES = [
		"nodebuffer",
		"arraybuffer",
		"fragments"
	];
	var hasBlob = typeof Blob !== "undefined";
	if (hasBlob) BINARY_TYPES.push("blob");
	module.exports = {
		BINARY_TYPES,
		EMPTY_BUFFER: Buffer.alloc(0),
		GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
		hasBlob,
		kForOnEventAttribute: Symbol("kIsForOnEventAttribute"),
		kListener: Symbol("kListener"),
		kStatusCode: Symbol("status-code"),
		kWebSocket: Symbol("websocket"),
		NOOP: () => {}
	};
}));
// __vite-optional-peer-dep:bufferutil:ws
var __vite_optional_peer_dep_bufferutil_ws_exports = /* @__PURE__ */ __exportAll({ default: () => __vite_optional_peer_dep_bufferutil_ws_default });
var __vite_optional_peer_dep_bufferutil_ws_default;
var init___vite_optional_peer_dep_bufferutil_ws = __esmMin((() => {
	__vite_optional_peer_dep_bufferutil_ws_default = {};
	throw new Error(`Could not resolve "bufferutil" imported by "ws". Is it installed?`);
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/buffer-util.js
var require_buffer_util = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var { EMPTY_BUFFER } = require_constants();
	var FastBuffer = Buffer[Symbol.species];
	/**
	* Merges an array of buffers into a new buffer.
	*
	* @param {Buffer[]} list The array of buffers to concat
	* @param {Number} totalLength The total length of buffers in the list
	* @return {Buffer} The resulting buffer
	* @public
	*/
	function concat(list, totalLength) {
		if (list.length === 0) return EMPTY_BUFFER;
		if (list.length === 1) return list[0];
		const target = Buffer.allocUnsafe(totalLength);
		let offset = 0;
		for (let i = 0; i < list.length; i++) {
			const buf = list[i];
			target.set(buf, offset);
			offset += buf.length;
		}
		if (offset < totalLength) return new FastBuffer(target.buffer, target.byteOffset, offset);
		return target;
	}
	/**
	* Masks a buffer using the given mask.
	*
	* @param {Buffer} source The buffer to mask
	* @param {Buffer} mask The mask to use
	* @param {Buffer} output The buffer where to store the result
	* @param {Number} offset The offset at which to start writing
	* @param {Number} length The number of bytes to mask.
	* @public
	*/
	function _mask(source, mask, output, offset, length) {
		for (let i = 0; i < length; i++) output[offset + i] = source[i] ^ mask[i & 3];
	}
	/**
	* Unmasks a buffer using the given mask.
	*
	* @param {Buffer} buffer The buffer to unmask
	* @param {Buffer} mask The mask to use
	* @public
	*/
	function _unmask(buffer, mask) {
		for (let i = 0; i < buffer.length; i++) buffer[i] ^= mask[i & 3];
	}
	/**
	* Converts a buffer to an `ArrayBuffer`.
	*
	* @param {Buffer} buf The buffer to convert
	* @return {ArrayBuffer} Converted buffer
	* @public
	*/
	function toArrayBuffer(buf) {
		if (buf.length === buf.buffer.byteLength) return buf.buffer;
		return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
	}
	/**
	* Converts `data` to a `Buffer`.
	*
	* @param {*} data The data to convert
	* @return {Buffer} The buffer
	* @throws {TypeError}
	* @public
	*/
	function toBuffer(data) {
		toBuffer.readOnly = true;
		if (Buffer.isBuffer(data)) return data;
		let buf;
		if (data instanceof ArrayBuffer) buf = new FastBuffer(data);
		else if (ArrayBuffer.isView(data)) buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
		else {
			buf = Buffer.from(data);
			toBuffer.readOnly = false;
		}
		return buf;
	}
	module.exports = {
		concat,
		mask: _mask,
		toArrayBuffer,
		toBuffer,
		unmask: _unmask
	};
	/* istanbul ignore else  */
	if (!process.env.WS_NO_BUFFER_UTIL) try {
		const bufferUtil = (init___vite_optional_peer_dep_bufferutil_ws(), __requireESM(__vite_optional_peer_dep_bufferutil_ws_exports));
		module.exports.mask = function(source, mask, output, offset, length) {
			if (length < 48) _mask(source, mask, output, offset, length);
			else bufferUtil.mask(source, mask, output, offset, length);
		};
		module.exports.unmask = function(buffer, mask) {
			if (buffer.length < 32) _unmask(buffer, mask);
			else bufferUtil.unmask(buffer, mask);
		};
	} catch (e) {}
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/limiter.js
var require_limiter = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var kDone = Symbol("kDone");
	var kRun = Symbol("kRun");
	/**
	* A very simple job queue with adjustable concurrency. Adapted from
	* https://github.com/STRML/async-limiter
	*/
	var Limiter = class {
		/**
		* Creates a new `Limiter`.
		*
		* @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
		*     to run concurrently
		*/
		constructor(concurrency) {
			this[kDone] = () => {
				this.pending--;
				this[kRun]();
			};
			this.concurrency = concurrency || 1e400;
			this.jobs = [];
			this.pending = 0;
		}
		/**
		* Adds a job to the queue.
		*
		* @param {Function} job The job to run
		* @public
		*/
		add(job) {
			this.jobs.push(job);
			this[kRun]();
		}
		/**
		* Removes a job from the queue and runs it if possible.
		*
		* @private
		*/
		[kRun]() {
			if (this.pending === this.concurrency) return;
			if (this.jobs.length) {
				const job = this.jobs.shift();
				this.pending++;
				job(this[kDone]);
			}
		}
	};
	module.exports = Limiter;
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var zlib = __require("zlib");
	var bufferUtil = require_buffer_util();
	var Limiter = require_limiter();
	var { kStatusCode } = require_constants();
	var FastBuffer = Buffer[Symbol.species];
	var TRAILER = Buffer.from([
		0,
		0,
		255,
		255
	]);
	var kPerMessageDeflate = Symbol("permessage-deflate");
	var kTotalLength = Symbol("total-length");
	var kCallback = Symbol("callback");
	var kBuffers = Symbol("buffers");
	var kError = Symbol("error");
	var zlibLimiter;
	/**
	* permessage-deflate implementation.
	*/
	var PerMessageDeflate = class {
		/**
		* Creates a PerMessageDeflate instance.
		*
		* @param {Object} [options] Configuration options
		* @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
		*     for, or request, a custom client window size
		* @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
		*     acknowledge disabling of client context takeover
		* @param {Number} [options.concurrencyLimit=10] The number of concurrent
		*     calls to zlib
		* @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
		*     use of a custom server window size
		* @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
		*     disabling of server context takeover
		* @param {Number} [options.threshold=1024] Size (in bytes) below which
		*     messages should not be compressed if context takeover is disabled
		* @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
		*     deflate
		* @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
		*     inflate
		* @param {Boolean} [isServer=false] Create the instance in either server or
		*     client mode
		* @param {Number} [maxPayload=0] The maximum allowed message length
		*/
		constructor(options, isServer, maxPayload) {
			this._maxPayload = maxPayload | 0;
			this._options = options || {};
			this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
			this._isServer = !!isServer;
			this._deflate = null;
			this._inflate = null;
			this.params = null;
			if (!zlibLimiter) zlibLimiter = new Limiter(this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10);
		}
		/**
		* @type {String}
		*/
		static get extensionName() {
			return "permessage-deflate";
		}
		/**
		* Create an extension negotiation offer.
		*
		* @return {Object} Extension parameters
		* @public
		*/
		offer() {
			const params = {};
			if (this._options.serverNoContextTakeover) params.server_no_context_takeover = true;
			if (this._options.clientNoContextTakeover) params.client_no_context_takeover = true;
			if (this._options.serverMaxWindowBits) params.server_max_window_bits = this._options.serverMaxWindowBits;
			if (this._options.clientMaxWindowBits) params.client_max_window_bits = this._options.clientMaxWindowBits;
			else if (this._options.clientMaxWindowBits == null) params.client_max_window_bits = true;
			return params;
		}
		/**
		* Accept an extension negotiation offer/response.
		*
		* @param {Array} configurations The extension negotiation offers/reponse
		* @return {Object} Accepted configuration
		* @public
		*/
		accept(configurations) {
			configurations = this.normalizeParams(configurations);
			this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
			return this.params;
		}
		/**
		* Releases all resources used by the extension.
		*
		* @public
		*/
		cleanup() {
			if (this._inflate) {
				this._inflate.close();
				this._inflate = null;
			}
			if (this._deflate) {
				const callback = this._deflate[kCallback];
				this._deflate.close();
				this._deflate = null;
				if (callback) callback(/* @__PURE__ */ new Error("The deflate stream was closed while data was being processed"));
			}
		}
		/**
		*  Accept an extension negotiation offer.
		*
		* @param {Array} offers The extension negotiation offers
		* @return {Object} Accepted configuration
		* @private
		*/
		acceptAsServer(offers) {
			const opts = this._options;
			const accepted = offers.find((params) => {
				if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && !params.client_max_window_bits) return false;
				return true;
			});
			if (!accepted) throw new Error("None of the extension offers can be accepted");
			if (opts.serverNoContextTakeover) accepted.server_no_context_takeover = true;
			if (opts.clientNoContextTakeover) accepted.client_no_context_takeover = true;
			if (typeof opts.serverMaxWindowBits === "number") accepted.server_max_window_bits = opts.serverMaxWindowBits;
			if (typeof opts.clientMaxWindowBits === "number") accepted.client_max_window_bits = opts.clientMaxWindowBits;
			else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) delete accepted.client_max_window_bits;
			return accepted;
		}
		/**
		* Accept the extension negotiation response.
		*
		* @param {Array} response The extension negotiation response
		* @return {Object} Accepted configuration
		* @private
		*/
		acceptAsClient(response) {
			const params = response[0];
			if (this._options.clientNoContextTakeover === false && params.client_no_context_takeover) throw new Error("Unexpected parameter \"client_no_context_takeover\"");
			if (!params.client_max_window_bits) {
				if (typeof this._options.clientMaxWindowBits === "number") params.client_max_window_bits = this._options.clientMaxWindowBits;
			} else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) throw new Error("Unexpected or invalid parameter \"client_max_window_bits\"");
			return params;
		}
		/**
		* Normalize parameters.
		*
		* @param {Array} configurations The extension negotiation offers/reponse
		* @return {Array} The offers/response with normalized parameters
		* @private
		*/
		normalizeParams(configurations) {
			configurations.forEach((params) => {
				Object.keys(params).forEach((key) => {
					let value = params[key];
					if (value.length > 1) throw new Error(`Parameter "${key}" must have only a single value`);
					value = value[0];
					if (key === "client_max_window_bits") {
						if (value !== true) {
							const num = +value;
							if (!Number.isInteger(num) || num < 8 || num > 15) throw new TypeError(`Invalid value for parameter "${key}": ${value}`);
							value = num;
						} else if (!this._isServer) throw new TypeError(`Invalid value for parameter "${key}": ${value}`);
					} else if (key === "server_max_window_bits") {
						const num = +value;
						if (!Number.isInteger(num) || num < 8 || num > 15) throw new TypeError(`Invalid value for parameter "${key}": ${value}`);
						value = num;
					} else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
						if (value !== true) throw new TypeError(`Invalid value for parameter "${key}": ${value}`);
					} else throw new Error(`Unknown parameter "${key}"`);
					params[key] = value;
				});
			});
			return configurations;
		}
		/**
		* Decompress data. Concurrency limited.
		*
		* @param {Buffer} data Compressed data
		* @param {Boolean} fin Specifies whether or not this is the last fragment
		* @param {Function} callback Callback
		* @public
		*/
		decompress(data, fin, callback) {
			zlibLimiter.add((done) => {
				this._decompress(data, fin, (err, result) => {
					done();
					callback(err, result);
				});
			});
		}
		/**
		* Compress data. Concurrency limited.
		*
		* @param {(Buffer|String)} data Data to compress
		* @param {Boolean} fin Specifies whether or not this is the last fragment
		* @param {Function} callback Callback
		* @public
		*/
		compress(data, fin, callback) {
			zlibLimiter.add((done) => {
				this._compress(data, fin, (err, result) => {
					done();
					callback(err, result);
				});
			});
		}
		/**
		* Decompress data.
		*
		* @param {Buffer} data Compressed data
		* @param {Boolean} fin Specifies whether or not this is the last fragment
		* @param {Function} callback Callback
		* @private
		*/
		_decompress(data, fin, callback) {
			const endpoint = this._isServer ? "client" : "server";
			if (!this._inflate) {
				const key = `${endpoint}_max_window_bits`;
				const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
				this._inflate = zlib.createInflateRaw({
					...this._options.zlibInflateOptions,
					windowBits
				});
				this._inflate[kPerMessageDeflate] = this;
				this._inflate[kTotalLength] = 0;
				this._inflate[kBuffers] = [];
				this._inflate.on("error", inflateOnError);
				this._inflate.on("data", inflateOnData);
			}
			this._inflate[kCallback] = callback;
			this._inflate.write(data);
			if (fin) this._inflate.write(TRAILER);
			this._inflate.flush(() => {
				const err = this._inflate[kError];
				if (err) {
					this._inflate.close();
					this._inflate = null;
					callback(err);
					return;
				}
				const data = bufferUtil.concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
				if (this._inflate._readableState.endEmitted) {
					this._inflate.close();
					this._inflate = null;
				} else {
					this._inflate[kTotalLength] = 0;
					this._inflate[kBuffers] = [];
					if (fin && this.params[`${endpoint}_no_context_takeover`]) this._inflate.reset();
				}
				callback(null, data);
			});
		}
		/**
		* Compress data.
		*
		* @param {(Buffer|String)} data Data to compress
		* @param {Boolean} fin Specifies whether or not this is the last fragment
		* @param {Function} callback Callback
		* @private
		*/
		_compress(data, fin, callback) {
			const endpoint = this._isServer ? "server" : "client";
			if (!this._deflate) {
				const key = `${endpoint}_max_window_bits`;
				const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
				this._deflate = zlib.createDeflateRaw({
					...this._options.zlibDeflateOptions,
					windowBits
				});
				this._deflate[kTotalLength] = 0;
				this._deflate[kBuffers] = [];
				this._deflate.on("data", deflateOnData);
			}
			this._deflate[kCallback] = callback;
			this._deflate.write(data);
			this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
				if (!this._deflate) return;
				let data = bufferUtil.concat(this._deflate[kBuffers], this._deflate[kTotalLength]);
				if (fin) data = new FastBuffer(data.buffer, data.byteOffset, data.length - 4);
				this._deflate[kCallback] = null;
				this._deflate[kTotalLength] = 0;
				this._deflate[kBuffers] = [];
				if (fin && this.params[`${endpoint}_no_context_takeover`]) this._deflate.reset();
				callback(null, data);
			});
		}
	};
	module.exports = PerMessageDeflate;
	/**
	* The listener of the `zlib.DeflateRaw` stream `'data'` event.
	*
	* @param {Buffer} chunk A chunk of data
	* @private
	*/
	function deflateOnData(chunk) {
		this[kBuffers].push(chunk);
		this[kTotalLength] += chunk.length;
	}
	/**
	* The listener of the `zlib.InflateRaw` stream `'data'` event.
	*
	* @param {Buffer} chunk A chunk of data
	* @private
	*/
	function inflateOnData(chunk) {
		this[kTotalLength] += chunk.length;
		if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
			this[kBuffers].push(chunk);
			return;
		}
		this[kError] = /* @__PURE__ */ new RangeError("Max payload size exceeded");
		this[kError].code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
		this[kError][kStatusCode] = 1009;
		this.removeListener("data", inflateOnData);
		this.reset();
	}
	/**
	* The listener of the `zlib.InflateRaw` stream `'error'` event.
	*
	* @param {Error} err The emitted error
	* @private
	*/
	function inflateOnError(err) {
		this[kPerMessageDeflate]._inflate = null;
		if (this[kError]) {
			this[kCallback](this[kError]);
			return;
		}
		err[kStatusCode] = 1007;
		this[kCallback](err);
	}
}));
// __vite-optional-peer-dep:utf-8-validate:ws
var __vite_optional_peer_dep_utf_8_validate_ws_exports = /* @__PURE__ */ __exportAll({ default: () => __vite_optional_peer_dep_utf_8_validate_ws_default });
var __vite_optional_peer_dep_utf_8_validate_ws_default;
var init___vite_optional_peer_dep_utf_8_validate_ws = __esmMin((() => {
	__vite_optional_peer_dep_utf_8_validate_ws_default = {};
	throw new Error(`Could not resolve "utf-8-validate" imported by "ws". Is it installed?`);
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/validation.js
var require_validation = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var { isUtf8 } = __require("buffer");
	var { hasBlob } = require_constants();
	var tokenChars = [
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		1,
		0,
		1,
		1,
		1,
		1,
		1,
		0,
		0,
		1,
		1,
		0,
		1,
		1,
		0,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		0,
		0,
		0,
		0,
		0,
		0,
		0,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		0,
		0,
		0,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		1,
		0,
		1,
		0,
		1,
		0
	];
	/**
	* Checks if a status code is allowed in a close frame.
	*
	* @param {Number} code The status code
	* @return {Boolean} `true` if the status code is valid, else `false`
	* @public
	*/
	function isValidStatusCode(code) {
		return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
	}
	/**
	* Checks if a given buffer contains only correct UTF-8.
	* Ported from https://www.cl.cam.ac.uk/%7Emgk25/ucs/utf8_check.c by
	* Markus Kuhn.
	*
	* @param {Buffer} buf The buffer to check
	* @return {Boolean} `true` if `buf` contains only correct UTF-8, else `false`
	* @public
	*/
	function _isValidUTF8(buf) {
		const len = buf.length;
		let i = 0;
		while (i < len) if ((buf[i] & 128) === 0) i++;
		else if ((buf[i] & 224) === 192) {
			if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) return false;
			i += 2;
		} else if ((buf[i] & 240) === 224) {
			if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || buf[i] === 237 && (buf[i + 1] & 224) === 160) return false;
			i += 3;
		} else if ((buf[i] & 248) === 240) {
			if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) return false;
			i += 4;
		} else return false;
		return true;
	}
	/**
	* Determines whether a value is a `Blob`.
	*
	* @param {*} value The value to be tested
	* @return {Boolean} `true` if `value` is a `Blob`, else `false`
	* @private
	*/
	function isBlob(value) {
		return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
	}
	module.exports = {
		isBlob,
		isValidStatusCode,
		isValidUTF8: _isValidUTF8,
		tokenChars
	};
	if (isUtf8) module.exports.isValidUTF8 = function(buf) {
		return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
	};
	else if (!process.env.WS_NO_UTF_8_VALIDATE) try {
		const isValidUTF8 = (init___vite_optional_peer_dep_utf_8_validate_ws(), __requireESM(__vite_optional_peer_dep_utf_8_validate_ws_exports));
		module.exports.isValidUTF8 = function(buf) {
			return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
		};
	} catch (e) {}
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/receiver.js
var require_receiver = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var { Writable } = __require("stream");
	var PerMessageDeflate = require_permessage_deflate();
	var { BINARY_TYPES, EMPTY_BUFFER, kStatusCode, kWebSocket } = require_constants();
	var { concat, toArrayBuffer, unmask } = require_buffer_util();
	var { isValidStatusCode, isValidUTF8 } = require_validation();
	var FastBuffer = Buffer[Symbol.species];
	var GET_INFO = 0;
	var GET_PAYLOAD_LENGTH_16 = 1;
	var GET_PAYLOAD_LENGTH_64 = 2;
	var GET_MASK = 3;
	var GET_DATA = 4;
	var INFLATING = 5;
	var DEFER_EVENT = 6;
	/**
	* HyBi Receiver implementation.
	*
	* @extends Writable
	*/
	var Receiver = class extends Writable {
		/**
		* Creates a Receiver instance.
		*
		* @param {Object} [options] Options object
		* @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
		*     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
		*     multiple times in the same tick
		* @param {String} [options.binaryType=nodebuffer] The type for binary data
		* @param {Object} [options.extensions] An object containing the negotiated
		*     extensions
		* @param {Boolean} [options.isServer=false] Specifies whether to operate in
		*     client or server mode
		* @param {Number} [options.maxPayload=0] The maximum allowed message length
		* @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
		*     not to skip UTF-8 validation for text and close messages
		*/
		constructor(options = {}) {
			super();
			this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
			this._binaryType = options.binaryType || BINARY_TYPES[0];
			this._extensions = options.extensions || {};
			this._isServer = !!options.isServer;
			this._maxPayload = options.maxPayload | 0;
			this._skipUTF8Validation = !!options.skipUTF8Validation;
			this[kWebSocket] = void 0;
			this._bufferedBytes = 0;
			this._buffers = [];
			this._compressed = false;
			this._payloadLength = 0;
			this._mask = void 0;
			this._fragmented = 0;
			this._masked = false;
			this._fin = false;
			this._opcode = 0;
			this._totalPayloadLength = 0;
			this._messageLength = 0;
			this._fragments = [];
			this._errored = false;
			this._loop = false;
			this._state = GET_INFO;
		}
		/**
		* Implements `Writable.prototype._write()`.
		*
		* @param {Buffer} chunk The chunk of data to write
		* @param {String} encoding The character encoding of `chunk`
		* @param {Function} cb Callback
		* @private
		*/
		_write(chunk, encoding, cb) {
			if (this._opcode === 8 && this._state == GET_INFO) return cb();
			this._bufferedBytes += chunk.length;
			this._buffers.push(chunk);
			this.startLoop(cb);
		}
		/**
		* Consumes `n` bytes from the buffered data.
		*
		* @param {Number} n The number of bytes to consume
		* @return {Buffer} The consumed bytes
		* @private
		*/
		consume(n) {
			this._bufferedBytes -= n;
			if (n === this._buffers[0].length) return this._buffers.shift();
			if (n < this._buffers[0].length) {
				const buf = this._buffers[0];
				this._buffers[0] = new FastBuffer(buf.buffer, buf.byteOffset + n, buf.length - n);
				return new FastBuffer(buf.buffer, buf.byteOffset, n);
			}
			const dst = Buffer.allocUnsafe(n);
			do {
				const buf = this._buffers[0];
				const offset = dst.length - n;
				if (n >= buf.length) dst.set(this._buffers.shift(), offset);
				else {
					dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
					this._buffers[0] = new FastBuffer(buf.buffer, buf.byteOffset + n, buf.length - n);
				}
				n -= buf.length;
			} while (n > 0);
			return dst;
		}
		/**
		* Starts the parsing loop.
		*
		* @param {Function} cb Callback
		* @private
		*/
		startLoop(cb) {
			this._loop = true;
			do
				switch (this._state) {
					case GET_INFO:
						this.getInfo(cb);
						break;
					case GET_PAYLOAD_LENGTH_16:
						this.getPayloadLength16(cb);
						break;
					case GET_PAYLOAD_LENGTH_64:
						this.getPayloadLength64(cb);
						break;
					case GET_MASK:
						this.getMask();
						break;
					case GET_DATA:
						this.getData(cb);
						break;
					case INFLATING:
					case DEFER_EVENT:
						this._loop = false;
						return;
				}
			while (this._loop);
			if (!this._errored) cb();
		}
		/**
		* Reads the first two bytes of a frame.
		*
		* @param {Function} cb Callback
		* @private
		*/
		getInfo(cb) {
			if (this._bufferedBytes < 2) {
				this._loop = false;
				return;
			}
			const buf = this.consume(2);
			if ((buf[0] & 48) !== 0) {
				cb(this.createError(RangeError, "RSV2 and RSV3 must be clear", true, 1002, "WS_ERR_UNEXPECTED_RSV_2_3"));
				return;
			}
			const compressed = (buf[0] & 64) === 64;
			if (compressed && !this._extensions[PerMessageDeflate.extensionName]) {
				cb(this.createError(RangeError, "RSV1 must be clear", true, 1002, "WS_ERR_UNEXPECTED_RSV_1"));
				return;
			}
			this._fin = (buf[0] & 128) === 128;
			this._opcode = buf[0] & 15;
			this._payloadLength = buf[1] & 127;
			if (this._opcode === 0) {
				if (compressed) {
					cb(this.createError(RangeError, "RSV1 must be clear", true, 1002, "WS_ERR_UNEXPECTED_RSV_1"));
					return;
				}
				if (!this._fragmented) {
					cb(this.createError(RangeError, "invalid opcode 0", true, 1002, "WS_ERR_INVALID_OPCODE"));
					return;
				}
				this._opcode = this._fragmented;
			} else if (this._opcode === 1 || this._opcode === 2) {
				if (this._fragmented) {
					cb(this.createError(RangeError, `invalid opcode ${this._opcode}`, true, 1002, "WS_ERR_INVALID_OPCODE"));
					return;
				}
				this._compressed = compressed;
			} else if (this._opcode > 7 && this._opcode < 11) {
				if (!this._fin) {
					cb(this.createError(RangeError, "FIN must be set", true, 1002, "WS_ERR_EXPECTED_FIN"));
					return;
				}
				if (compressed) {
					cb(this.createError(RangeError, "RSV1 must be clear", true, 1002, "WS_ERR_UNEXPECTED_RSV_1"));
					return;
				}
				if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
					cb(this.createError(RangeError, `invalid payload length ${this._payloadLength}`, true, 1002, "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"));
					return;
				}
			} else {
				cb(this.createError(RangeError, `invalid opcode ${this._opcode}`, true, 1002, "WS_ERR_INVALID_OPCODE"));
				return;
			}
			if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
			this._masked = (buf[1] & 128) === 128;
			if (this._isServer) {
				if (!this._masked) {
					cb(this.createError(RangeError, "MASK must be set", true, 1002, "WS_ERR_EXPECTED_MASK"));
					return;
				}
			} else if (this._masked) {
				cb(this.createError(RangeError, "MASK must be clear", true, 1002, "WS_ERR_UNEXPECTED_MASK"));
				return;
			}
			if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
			else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
			else this.haveLength(cb);
		}
		/**
		* Gets extended payload length (7+16).
		*
		* @param {Function} cb Callback
		* @private
		*/
		getPayloadLength16(cb) {
			if (this._bufferedBytes < 2) {
				this._loop = false;
				return;
			}
			this._payloadLength = this.consume(2).readUInt16BE(0);
			this.haveLength(cb);
		}
		/**
		* Gets extended payload length (7+64).
		*
		* @param {Function} cb Callback
		* @private
		*/
		getPayloadLength64(cb) {
			if (this._bufferedBytes < 8) {
				this._loop = false;
				return;
			}
			const buf = this.consume(8);
			const num = buf.readUInt32BE(0);
			if (num > Math.pow(2, 21) - 1) {
				cb(this.createError(RangeError, "Unsupported WebSocket frame: payload length > 2^53 - 1", false, 1009, "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"));
				return;
			}
			this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
			this.haveLength(cb);
		}
		/**
		* Payload length has been read.
		*
		* @param {Function} cb Callback
		* @private
		*/
		haveLength(cb) {
			if (this._payloadLength && this._opcode < 8) {
				this._totalPayloadLength += this._payloadLength;
				if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
					cb(this.createError(RangeError, "Max payload size exceeded", false, 1009, "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"));
					return;
				}
			}
			if (this._masked) this._state = GET_MASK;
			else this._state = GET_DATA;
		}
		/**
		* Reads mask bytes.
		*
		* @private
		*/
		getMask() {
			if (this._bufferedBytes < 4) {
				this._loop = false;
				return;
			}
			this._mask = this.consume(4);
			this._state = GET_DATA;
		}
		/**
		* Reads data bytes.
		*
		* @param {Function} cb Callback
		* @private
		*/
		getData(cb) {
			let data = EMPTY_BUFFER;
			if (this._payloadLength) {
				if (this._bufferedBytes < this._payloadLength) {
					this._loop = false;
					return;
				}
				data = this.consume(this._payloadLength);
				if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) unmask(data, this._mask);
			}
			if (this._opcode > 7) {
				this.controlMessage(data, cb);
				return;
			}
			if (this._compressed) {
				this._state = INFLATING;
				this.decompress(data, cb);
				return;
			}
			if (data.length) {
				this._messageLength = this._totalPayloadLength;
				this._fragments.push(data);
			}
			this.dataMessage(cb);
		}
		/**
		* Decompresses data.
		*
		* @param {Buffer} data Compressed data
		* @param {Function} cb Callback
		* @private
		*/
		decompress(data, cb) {
			this._extensions[PerMessageDeflate.extensionName].decompress(data, this._fin, (err, buf) => {
				if (err) return cb(err);
				if (buf.length) {
					this._messageLength += buf.length;
					if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
						cb(this.createError(RangeError, "Max payload size exceeded", false, 1009, "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"));
						return;
					}
					this._fragments.push(buf);
				}
				this.dataMessage(cb);
				if (this._state === GET_INFO) this.startLoop(cb);
			});
		}
		/**
		* Handles a data message.
		*
		* @param {Function} cb Callback
		* @private
		*/
		dataMessage(cb) {
			if (!this._fin) {
				this._state = GET_INFO;
				return;
			}
			const messageLength = this._messageLength;
			const fragments = this._fragments;
			this._totalPayloadLength = 0;
			this._messageLength = 0;
			this._fragmented = 0;
			this._fragments = [];
			if (this._opcode === 2) {
				let data;
				if (this._binaryType === "nodebuffer") data = concat(fragments, messageLength);
				else if (this._binaryType === "arraybuffer") data = toArrayBuffer(concat(fragments, messageLength));
				else if (this._binaryType === "blob") data = new Blob(fragments);
				else data = fragments;
				if (this._allowSynchronousEvents) {
					this.emit("message", data, true);
					this._state = GET_INFO;
				} else {
					this._state = DEFER_EVENT;
					setImmediate(() => {
						this.emit("message", data, true);
						this._state = GET_INFO;
						this.startLoop(cb);
					});
				}
			} else {
				const buf = concat(fragments, messageLength);
				if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
					cb(this.createError(Error, "invalid UTF-8 sequence", true, 1007, "WS_ERR_INVALID_UTF8"));
					return;
				}
				if (this._state === INFLATING || this._allowSynchronousEvents) {
					this.emit("message", buf, false);
					this._state = GET_INFO;
				} else {
					this._state = DEFER_EVENT;
					setImmediate(() => {
						this.emit("message", buf, false);
						this._state = GET_INFO;
						this.startLoop(cb);
					});
				}
			}
		}
		/**
		* Handles a control message.
		*
		* @param {Buffer} data Data to handle
		* @return {(Error|RangeError|undefined)} A possible error
		* @private
		*/
		controlMessage(data, cb) {
			if (this._opcode === 8) {
				if (data.length === 0) {
					this._loop = false;
					this.emit("conclude", 1005, EMPTY_BUFFER);
					this.end();
				} else {
					const code = data.readUInt16BE(0);
					if (!isValidStatusCode(code)) {
						cb(this.createError(RangeError, `invalid status code ${code}`, true, 1002, "WS_ERR_INVALID_CLOSE_CODE"));
						return;
					}
					const buf = new FastBuffer(data.buffer, data.byteOffset + 2, data.length - 2);
					if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
						cb(this.createError(Error, "invalid UTF-8 sequence", true, 1007, "WS_ERR_INVALID_UTF8"));
						return;
					}
					this._loop = false;
					this.emit("conclude", code, buf);
					this.end();
				}
				this._state = GET_INFO;
				return;
			}
			if (this._allowSynchronousEvents) {
				this.emit(this._opcode === 9 ? "ping" : "pong", data);
				this._state = GET_INFO;
			} else {
				this._state = DEFER_EVENT;
				setImmediate(() => {
					this.emit(this._opcode === 9 ? "ping" : "pong", data);
					this._state = GET_INFO;
					this.startLoop(cb);
				});
			}
		}
		/**
		* Builds an error object.
		*
		* @param {function(new:Error|RangeError)} ErrorCtor The error constructor
		* @param {String} message The error message
		* @param {Boolean} prefix Specifies whether or not to add a default prefix to
		*     `message`
		* @param {Number} statusCode The status code
		* @param {String} errorCode The exposed error code
		* @return {(Error|RangeError)} The error
		* @private
		*/
		createError(ErrorCtor, message, prefix, statusCode, errorCode) {
			this._loop = false;
			this._errored = true;
			const err = new ErrorCtor(prefix ? `Invalid WebSocket frame: ${message}` : message);
			Error.captureStackTrace(err, this.createError);
			err.code = errorCode;
			err[kStatusCode] = statusCode;
			return err;
		}
	};
	module.exports = Receiver;
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/sender.js
var require_sender = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var { Duplex } = __require("stream");
	var { randomFillSync } = __require("crypto");
	var PerMessageDeflate = require_permessage_deflate();
	var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
	var { isBlob, isValidStatusCode } = require_validation();
	var { mask: applyMask, toBuffer } = require_buffer_util();
	var kByteLength = Symbol("kByteLength");
	var maskBuffer = Buffer.alloc(4);
	var RANDOM_POOL_SIZE = 8192;
	var randomPool;
	var randomPoolPointer = RANDOM_POOL_SIZE;
	var DEFAULT = 0;
	var DEFLATING = 1;
	var GET_BLOB_DATA = 2;
	module.exports = class Sender {
		/**
		* Creates a Sender instance.
		*
		* @param {Duplex} socket The connection socket
		* @param {Object} [extensions] An object containing the negotiated extensions
		* @param {Function} [generateMask] The function used to generate the masking
		*     key
		*/
		constructor(socket, extensions, generateMask) {
			this._extensions = extensions || {};
			if (generateMask) {
				this._generateMask = generateMask;
				this._maskBuffer = Buffer.alloc(4);
			}
			this._socket = socket;
			this._firstFragment = true;
			this._compress = false;
			this._bufferedBytes = 0;
			this._queue = [];
			this._state = DEFAULT;
			this.onerror = NOOP;
			this[kWebSocket] = void 0;
		}
		/**
		* Frames a piece of data according to the HyBi WebSocket protocol.
		*
		* @param {(Buffer|String)} data The data to frame
		* @param {Object} options Options object
		* @param {Boolean} [options.fin=false] Specifies whether or not to set the
		*     FIN bit
		* @param {Function} [options.generateMask] The function used to generate the
		*     masking key
		* @param {Boolean} [options.mask=false] Specifies whether or not to mask
		*     `data`
		* @param {Buffer} [options.maskBuffer] The buffer used to store the masking
		*     key
		* @param {Number} options.opcode The opcode
		* @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
		*     modified
		* @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
		*     RSV1 bit
		* @return {(Buffer|String)[]} The framed data
		* @public
		*/
		static frame(data, options) {
			let mask;
			let merge = false;
			let offset = 2;
			let skipMasking = false;
			if (options.mask) {
				mask = options.maskBuffer || maskBuffer;
				if (options.generateMask) options.generateMask(mask);
				else {
					if (randomPoolPointer === RANDOM_POOL_SIZE) {
						/* istanbul ignore else  */
						if (randomPool === void 0) randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
						randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
						randomPoolPointer = 0;
					}
					mask[0] = randomPool[randomPoolPointer++];
					mask[1] = randomPool[randomPoolPointer++];
					mask[2] = randomPool[randomPoolPointer++];
					mask[3] = randomPool[randomPoolPointer++];
				}
				skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
				offset = 6;
			}
			let dataLength;
			if (typeof data === "string") {
				if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) dataLength = options[kByteLength];
				else {
					data = Buffer.from(data);
					dataLength = data.length;
				}
			} else {
				dataLength = data.length;
				merge = options.mask && options.readOnly && !skipMasking;
			}
			let payloadLength = dataLength;
			if (dataLength >= 65536) {
				offset += 8;
				payloadLength = 127;
			} else if (dataLength > 125) {
				offset += 2;
				payloadLength = 126;
			}
			const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
			target[0] = options.fin ? options.opcode | 128 : options.opcode;
			if (options.rsv1) target[0] |= 64;
			target[1] = payloadLength;
			if (payloadLength === 126) target.writeUInt16BE(dataLength, 2);
			else if (payloadLength === 127) {
				target[2] = target[3] = 0;
				target.writeUIntBE(dataLength, 4, 6);
			}
			if (!options.mask) return [target, data];
			target[1] |= 128;
			target[offset - 4] = mask[0];
			target[offset - 3] = mask[1];
			target[offset - 2] = mask[2];
			target[offset - 1] = mask[3];
			if (skipMasking) return [target, data];
			if (merge) {
				applyMask(data, mask, target, offset, dataLength);
				return [target];
			}
			applyMask(data, mask, data, 0, dataLength);
			return [target, data];
		}
		/**
		* Sends a close message to the other peer.
		*
		* @param {Number} [code] The status code component of the body
		* @param {(String|Buffer)} [data] The message component of the body
		* @param {Boolean} [mask=false] Specifies whether or not to mask the message
		* @param {Function} [cb] Callback
		* @public
		*/
		close(code, data, mask, cb) {
			let buf;
			if (code === void 0) buf = EMPTY_BUFFER;
			else if (typeof code !== "number" || !isValidStatusCode(code)) throw new TypeError("First argument must be a valid error code number");
			else if (data === void 0 || !data.length) {
				buf = Buffer.allocUnsafe(2);
				buf.writeUInt16BE(code, 0);
			} else {
				const length = Buffer.byteLength(data);
				if (length > 123) throw new RangeError("The message must not be greater than 123 bytes");
				buf = Buffer.allocUnsafe(2 + length);
				buf.writeUInt16BE(code, 0);
				if (typeof data === "string") buf.write(data, 2);
				else buf.set(data, 2);
			}
			const options = {
				[kByteLength]: buf.length,
				fin: true,
				generateMask: this._generateMask,
				mask,
				maskBuffer: this._maskBuffer,
				opcode: 8,
				readOnly: false,
				rsv1: false
			};
			if (this._state !== DEFAULT) this.enqueue([
				this.dispatch,
				buf,
				false,
				options,
				cb
			]);
			else this.sendFrame(Sender.frame(buf, options), cb);
		}
		/**
		* Sends a ping message to the other peer.
		*
		* @param {*} data The message to send
		* @param {Boolean} [mask=false] Specifies whether or not to mask `data`
		* @param {Function} [cb] Callback
		* @public
		*/
		ping(data, mask, cb) {
			let byteLength;
			let readOnly;
			if (typeof data === "string") {
				byteLength = Buffer.byteLength(data);
				readOnly = false;
			} else if (isBlob(data)) {
				byteLength = data.size;
				readOnly = false;
			} else {
				data = toBuffer(data);
				byteLength = data.length;
				readOnly = toBuffer.readOnly;
			}
			if (byteLength > 125) throw new RangeError("The data size must not be greater than 125 bytes");
			const options = {
				[kByteLength]: byteLength,
				fin: true,
				generateMask: this._generateMask,
				mask,
				maskBuffer: this._maskBuffer,
				opcode: 9,
				readOnly,
				rsv1: false
			};
			if (isBlob(data)) {
				if (this._state !== DEFAULT) this.enqueue([
					this.getBlobData,
					data,
					false,
					options,
					cb
				]);
				else this.getBlobData(data, false, options, cb);
			} else if (this._state !== DEFAULT) this.enqueue([
				this.dispatch,
				data,
				false,
				options,
				cb
			]);
			else this.sendFrame(Sender.frame(data, options), cb);
		}
		/**
		* Sends a pong message to the other peer.
		*
		* @param {*} data The message to send
		* @param {Boolean} [mask=false] Specifies whether or not to mask `data`
		* @param {Function} [cb] Callback
		* @public
		*/
		pong(data, mask, cb) {
			let byteLength;
			let readOnly;
			if (typeof data === "string") {
				byteLength = Buffer.byteLength(data);
				readOnly = false;
			} else if (isBlob(data)) {
				byteLength = data.size;
				readOnly = false;
			} else {
				data = toBuffer(data);
				byteLength = data.length;
				readOnly = toBuffer.readOnly;
			}
			if (byteLength > 125) throw new RangeError("The data size must not be greater than 125 bytes");
			const options = {
				[kByteLength]: byteLength,
				fin: true,
				generateMask: this._generateMask,
				mask,
				maskBuffer: this._maskBuffer,
				opcode: 10,
				readOnly,
				rsv1: false
			};
			if (isBlob(data)) {
				if (this._state !== DEFAULT) this.enqueue([
					this.getBlobData,
					data,
					false,
					options,
					cb
				]);
				else this.getBlobData(data, false, options, cb);
			} else if (this._state !== DEFAULT) this.enqueue([
				this.dispatch,
				data,
				false,
				options,
				cb
			]);
			else this.sendFrame(Sender.frame(data, options), cb);
		}
		/**
		* Sends a data message to the other peer.
		*
		* @param {*} data The message to send
		* @param {Object} options Options object
		* @param {Boolean} [options.binary=false] Specifies whether `data` is binary
		*     or text
		* @param {Boolean} [options.compress=false] Specifies whether or not to
		*     compress `data`
		* @param {Boolean} [options.fin=false] Specifies whether the fragment is the
		*     last one
		* @param {Boolean} [options.mask=false] Specifies whether or not to mask
		*     `data`
		* @param {Function} [cb] Callback
		* @public
		*/
		send(data, options, cb) {
			const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
			let opcode = options.binary ? 2 : 1;
			let rsv1 = options.compress;
			let byteLength;
			let readOnly;
			if (typeof data === "string") {
				byteLength = Buffer.byteLength(data);
				readOnly = false;
			} else if (isBlob(data)) {
				byteLength = data.size;
				readOnly = false;
			} else {
				data = toBuffer(data);
				byteLength = data.length;
				readOnly = toBuffer.readOnly;
			}
			if (this._firstFragment) {
				this._firstFragment = false;
				if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) rsv1 = byteLength >= perMessageDeflate._threshold;
				this._compress = rsv1;
			} else {
				rsv1 = false;
				opcode = 0;
			}
			if (options.fin) this._firstFragment = true;
			const opts = {
				[kByteLength]: byteLength,
				fin: options.fin,
				generateMask: this._generateMask,
				mask: options.mask,
				maskBuffer: this._maskBuffer,
				opcode,
				readOnly,
				rsv1
			};
			if (isBlob(data)) {
				if (this._state !== DEFAULT) this.enqueue([
					this.getBlobData,
					data,
					this._compress,
					opts,
					cb
				]);
				else this.getBlobData(data, this._compress, opts, cb);
			} else if (this._state !== DEFAULT) this.enqueue([
				this.dispatch,
				data,
				this._compress,
				opts,
				cb
			]);
			else this.dispatch(data, this._compress, opts, cb);
		}
		/**
		* Gets the contents of a blob as binary data.
		*
		* @param {Blob} blob The blob
		* @param {Boolean} [compress=false] Specifies whether or not to compress
		*     the data
		* @param {Object} options Options object
		* @param {Boolean} [options.fin=false] Specifies whether or not to set the
		*     FIN bit
		* @param {Function} [options.generateMask] The function used to generate the
		*     masking key
		* @param {Boolean} [options.mask=false] Specifies whether or not to mask
		*     `data`
		* @param {Buffer} [options.maskBuffer] The buffer used to store the masking
		*     key
		* @param {Number} options.opcode The opcode
		* @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
		*     modified
		* @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
		*     RSV1 bit
		* @param {Function} [cb] Callback
		* @private
		*/
		getBlobData(blob, compress, options, cb) {
			this._bufferedBytes += options[kByteLength];
			this._state = GET_BLOB_DATA;
			blob.arrayBuffer().then((arrayBuffer) => {
				if (this._socket.destroyed) {
					const err = /* @__PURE__ */ new Error("The socket was closed while the blob was being read");
					process.nextTick(callCallbacks, this, err, cb);
					return;
				}
				this._bufferedBytes -= options[kByteLength];
				const data = toBuffer(arrayBuffer);
				if (!compress) {
					this._state = DEFAULT;
					this.sendFrame(Sender.frame(data, options), cb);
					this.dequeue();
				} else this.dispatch(data, compress, options, cb);
			}).catch((err) => {
				process.nextTick(onError, this, err, cb);
			});
		}
		/**
		* Dispatches a message.
		*
		* @param {(Buffer|String)} data The message to send
		* @param {Boolean} [compress=false] Specifies whether or not to compress
		*     `data`
		* @param {Object} options Options object
		* @param {Boolean} [options.fin=false] Specifies whether or not to set the
		*     FIN bit
		* @param {Function} [options.generateMask] The function used to generate the
		*     masking key
		* @param {Boolean} [options.mask=false] Specifies whether or not to mask
		*     `data`
		* @param {Buffer} [options.maskBuffer] The buffer used to store the masking
		*     key
		* @param {Number} options.opcode The opcode
		* @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
		*     modified
		* @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
		*     RSV1 bit
		* @param {Function} [cb] Callback
		* @private
		*/
		dispatch(data, compress, options, cb) {
			if (!compress) {
				this.sendFrame(Sender.frame(data, options), cb);
				return;
			}
			const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
			this._bufferedBytes += options[kByteLength];
			this._state = DEFLATING;
			perMessageDeflate.compress(data, options.fin, (_, buf) => {
				if (this._socket.destroyed) {
					const err = /* @__PURE__ */ new Error("The socket was closed while data was being compressed");
					callCallbacks(this, err, cb);
					return;
				}
				this._bufferedBytes -= options[kByteLength];
				this._state = DEFAULT;
				options.readOnly = false;
				this.sendFrame(Sender.frame(buf, options), cb);
				this.dequeue();
			});
		}
		/**
		* Executes queued send operations.
		*
		* @private
		*/
		dequeue() {
			while (this._state === DEFAULT && this._queue.length) {
				const params = this._queue.shift();
				this._bufferedBytes -= params[3][kByteLength];
				Reflect.apply(params[0], this, params.slice(1));
			}
		}
		/**
		* Enqueues a send operation.
		*
		* @param {Array} params Send operation parameters.
		* @private
		*/
		enqueue(params) {
			this._bufferedBytes += params[3][kByteLength];
			this._queue.push(params);
		}
		/**
		* Sends a frame.
		*
		* @param {(Buffer | String)[]} list The frame to send
		* @param {Function} [cb] Callback
		* @private
		*/
		sendFrame(list, cb) {
			if (list.length === 2) {
				this._socket.cork();
				this._socket.write(list[0]);
				this._socket.write(list[1], cb);
				this._socket.uncork();
			} else this._socket.write(list[0], cb);
		}
	};
	/**
	* Calls queued callbacks with an error.
	*
	* @param {Sender} sender The `Sender` instance
	* @param {Error} err The error to call the callbacks with
	* @param {Function} [cb] The first callback
	* @private
	*/
	function callCallbacks(sender, err, cb) {
		if (typeof cb === "function") cb(err);
		for (let i = 0; i < sender._queue.length; i++) {
			const params = sender._queue[i];
			const callback = params[params.length - 1];
			if (typeof callback === "function") callback(err);
		}
	}
	/**
	* Handles a `Sender` error.
	*
	* @param {Sender} sender The `Sender` instance
	* @param {Error} err The error
	* @param {Function} [cb] The first pending callback
	* @private
	*/
	function onError(sender, err, cb) {
		callCallbacks(sender, err, cb);
		sender.onerror(err);
	}
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/event-target.js
var require_event_target = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var { kForOnEventAttribute, kListener } = require_constants();
	var kCode = Symbol("kCode");
	var kData = Symbol("kData");
	var kError = Symbol("kError");
	var kMessage = Symbol("kMessage");
	var kReason = Symbol("kReason");
	var kTarget = Symbol("kTarget");
	var kType = Symbol("kType");
	var kWasClean = Symbol("kWasClean");
	/**
	* Class representing an event.
	*/
	var Event = class {
		/**
		* Create a new `Event`.
		*
		* @param {String} type The name of the event
		* @throws {TypeError} If the `type` argument is not specified
		*/
		constructor(type) {
			this[kTarget] = null;
			this[kType] = type;
		}
		/**
		* @type {*}
		*/
		get target() {
			return this[kTarget];
		}
		/**
		* @type {String}
		*/
		get type() {
			return this[kType];
		}
	};
	Object.defineProperty(Event.prototype, "target", { enumerable: true });
	Object.defineProperty(Event.prototype, "type", { enumerable: true });
	/**
	* Class representing a close event.
	*
	* @extends Event
	*/
	var CloseEvent = class extends Event {
		/**
		* Create a new `CloseEvent`.
		*
		* @param {String} type The name of the event
		* @param {Object} [options] A dictionary object that allows for setting
		*     attributes via object members of the same name
		* @param {Number} [options.code=0] The status code explaining why the
		*     connection was closed
		* @param {String} [options.reason=''] A human-readable string explaining why
		*     the connection was closed
		* @param {Boolean} [options.wasClean=false] Indicates whether or not the
		*     connection was cleanly closed
		*/
		constructor(type, options = {}) {
			super(type);
			this[kCode] = options.code === void 0 ? 0 : options.code;
			this[kReason] = options.reason === void 0 ? "" : options.reason;
			this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
		}
		/**
		* @type {Number}
		*/
		get code() {
			return this[kCode];
		}
		/**
		* @type {String}
		*/
		get reason() {
			return this[kReason];
		}
		/**
		* @type {Boolean}
		*/
		get wasClean() {
			return this[kWasClean];
		}
	};
	Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
	Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
	Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
	/**
	* Class representing an error event.
	*
	* @extends Event
	*/
	var ErrorEvent = class extends Event {
		/**
		* Create a new `ErrorEvent`.
		*
		* @param {String} type The name of the event
		* @param {Object} [options] A dictionary object that allows for setting
		*     attributes via object members of the same name
		* @param {*} [options.error=null] The error that generated this event
		* @param {String} [options.message=''] The error message
		*/
		constructor(type, options = {}) {
			super(type);
			this[kError] = options.error === void 0 ? null : options.error;
			this[kMessage] = options.message === void 0 ? "" : options.message;
		}
		/**
		* @type {*}
		*/
		get error() {
			return this[kError];
		}
		/**
		* @type {String}
		*/
		get message() {
			return this[kMessage];
		}
	};
	Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
	Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
	/**
	* Class representing a message event.
	*
	* @extends Event
	*/
	var MessageEvent = class extends Event {
		/**
		* Create a new `MessageEvent`.
		*
		* @param {String} type The name of the event
		* @param {Object} [options] A dictionary object that allows for setting
		*     attributes via object members of the same name
		* @param {*} [options.data=null] The message content
		*/
		constructor(type, options = {}) {
			super(type);
			this[kData] = options.data === void 0 ? null : options.data;
		}
		/**
		* @type {*}
		*/
		get data() {
			return this[kData];
		}
	};
	Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
	module.exports = {
		CloseEvent,
		ErrorEvent,
		Event,
		EventTarget: {
			/**
			* Register an event listener.
			*
			* @param {String} type A string representing the event type to listen for
			* @param {(Function|Object)} handler The listener to add
			* @param {Object} [options] An options object specifies characteristics about
			*     the event listener
			* @param {Boolean} [options.once=false] A `Boolean` indicating that the
			*     listener should be invoked at most once after being added. If `true`,
			*     the listener would be automatically removed when invoked.
			* @public
			*/
			addEventListener(type, handler, options = {}) {
				for (const listener of this.listeners(type)) if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) return;
				let wrapper;
				if (type === "message") wrapper = function onMessage(data, isBinary) {
					const event = new MessageEvent("message", { data: isBinary ? data : data.toString() });
					event[kTarget] = this;
					callListener(handler, this, event);
				};
				else if (type === "close") wrapper = function onClose(code, message) {
					const event = new CloseEvent("close", {
						code,
						reason: message.toString(),
						wasClean: this._closeFrameReceived && this._closeFrameSent
					});
					event[kTarget] = this;
					callListener(handler, this, event);
				};
				else if (type === "error") wrapper = function onError(error) {
					const event = new ErrorEvent("error", {
						error,
						message: error.message
					});
					event[kTarget] = this;
					callListener(handler, this, event);
				};
				else if (type === "open") wrapper = function onOpen() {
					const event = new Event("open");
					event[kTarget] = this;
					callListener(handler, this, event);
				};
				else return;
				wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
				wrapper[kListener] = handler;
				if (options.once) this.once(type, wrapper);
				else this.on(type, wrapper);
			},
			/**
			* Remove an event listener.
			*
			* @param {String} type A string representing the event type to remove
			* @param {(Function|Object)} handler The listener to remove
			* @public
			*/
			removeEventListener(type, handler) {
				for (const listener of this.listeners(type)) if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
					this.removeListener(type, listener);
					break;
				}
			}
		},
		MessageEvent
	};
	/**
	* Call an event listener
	*
	* @param {(Function|Object)} listener The listener to call
	* @param {*} thisArg The value to use as `this`` when calling the listener
	* @param {Event} event The event to pass to the listener
	* @private
	*/
	function callListener(listener, thisArg, event) {
		if (typeof listener === "object" && listener.handleEvent) listener.handleEvent.call(listener, event);
		else listener.call(thisArg, event);
	}
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/extension.js
var require_extension = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var { tokenChars } = require_validation();
	/**
	* Adds an offer to the map of extension offers or a parameter to the map of
	* parameters.
	*
	* @param {Object} dest The map of extension offers or parameters
	* @param {String} name The extension or parameter name
	* @param {(Object|Boolean|String)} elem The extension parameters or the
	*     parameter value
	* @private
	*/
	function push(dest, name, elem) {
		if (dest[name] === void 0) dest[name] = [elem];
		else dest[name].push(elem);
	}
	/**
	* Parses the `Sec-WebSocket-Extensions` header into an object.
	*
	* @param {String} header The field value of the header
	* @return {Object} The parsed object
	* @public
	*/
	function parse(header) {
		const offers = Object.create(null);
		let params = Object.create(null);
		let mustUnescape = false;
		let isEscaping = false;
		let inQuotes = false;
		let extensionName;
		let paramName;
		let start = -1;
		let code = -1;
		let end = -1;
		let i = 0;
		for (; i < header.length; i++) {
			code = header.charCodeAt(i);
			if (extensionName === void 0) {
				if (end === -1 && tokenChars[code] === 1) {
					if (start === -1) start = i;
				} else if (i !== 0 && (code === 32 || code === 9)) {
					if (end === -1 && start !== -1) end = i;
				} else if (code === 59 || code === 44) {
					if (start === -1) throw new SyntaxError(`Unexpected character at index ${i}`);
					if (end === -1) end = i;
					const name = header.slice(start, end);
					if (code === 44) {
						push(offers, name, params);
						params = Object.create(null);
					} else extensionName = name;
					start = end = -1;
				} else throw new SyntaxError(`Unexpected character at index ${i}`);
			} else if (paramName === void 0) {
				if (end === -1 && tokenChars[code] === 1) {
					if (start === -1) start = i;
				} else if (code === 32 || code === 9) {
					if (end === -1 && start !== -1) end = i;
				} else if (code === 59 || code === 44) {
					if (start === -1) throw new SyntaxError(`Unexpected character at index ${i}`);
					if (end === -1) end = i;
					push(params, header.slice(start, end), true);
					if (code === 44) {
						push(offers, extensionName, params);
						params = Object.create(null);
						extensionName = void 0;
					}
					start = end = -1;
				} else if (code === 61 && start !== -1 && end === -1) {
					paramName = header.slice(start, i);
					start = end = -1;
				} else throw new SyntaxError(`Unexpected character at index ${i}`);
			} else if (isEscaping) {
				if (tokenChars[code] !== 1) throw new SyntaxError(`Unexpected character at index ${i}`);
				if (start === -1) start = i;
				else if (!mustUnescape) mustUnescape = true;
				isEscaping = false;
			} else if (inQuotes) {
				if (tokenChars[code] === 1) {
					if (start === -1) start = i;
				} else if (code === 34 && start !== -1) {
					inQuotes = false;
					end = i;
				} else if (code === 92) isEscaping = true;
				else throw new SyntaxError(`Unexpected character at index ${i}`);
			} else if (code === 34 && header.charCodeAt(i - 1) === 61) inQuotes = true;
			else if (end === -1 && tokenChars[code] === 1) {
				if (start === -1) start = i;
			} else if (start !== -1 && (code === 32 || code === 9)) {
				if (end === -1) end = i;
			} else if (code === 59 || code === 44) {
				if (start === -1) throw new SyntaxError(`Unexpected character at index ${i}`);
				if (end === -1) end = i;
				let value = header.slice(start, end);
				if (mustUnescape) {
					value = value.replace(/\\/g, "");
					mustUnescape = false;
				}
				push(params, paramName, value);
				if (code === 44) {
					push(offers, extensionName, params);
					params = Object.create(null);
					extensionName = void 0;
				}
				paramName = void 0;
				start = end = -1;
			} else throw new SyntaxError(`Unexpected character at index ${i}`);
		}
		if (start === -1 || inQuotes || code === 32 || code === 9) throw new SyntaxError("Unexpected end of input");
		if (end === -1) end = i;
		const token = header.slice(start, end);
		if (extensionName === void 0) push(offers, token, params);
		else {
			if (paramName === void 0) push(params, token, true);
			else if (mustUnescape) push(params, paramName, token.replace(/\\/g, ""));
			else push(params, paramName, token);
			push(offers, extensionName, params);
		}
		return offers;
	}
	/**
	* Builds the `Sec-WebSocket-Extensions` header field value.
	*
	* @param {Object} extensions The map of extensions and parameters to format
	* @return {String} A string representing the given object
	* @public
	*/
	function format(extensions) {
		return Object.keys(extensions).map((extension) => {
			let configurations = extensions[extension];
			if (!Array.isArray(configurations)) configurations = [configurations];
			return configurations.map((params) => {
				return [extension].concat(Object.keys(params).map((k) => {
					let values = params[k];
					if (!Array.isArray(values)) values = [values];
					return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
				})).join("; ");
			}).join(", ");
		}).join(", ");
	}
	module.exports = {
		format,
		parse
	};
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/websocket.js
var require_websocket = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var EventEmitter = __require("events");
	var https = __require("https");
	var http = __require("http");
	var net = __require("net");
	var tls = __require("tls");
	var { randomBytes, createHash } = __require("crypto");
	var { Duplex, Readable } = __require("stream");
	var { URL } = __require("url");
	var PerMessageDeflate = require_permessage_deflate();
	var Receiver = require_receiver();
	var Sender = require_sender();
	var { isBlob } = require_validation();
	var { BINARY_TYPES, EMPTY_BUFFER, GUID, kForOnEventAttribute, kListener, kStatusCode, kWebSocket, NOOP } = require_constants();
	var { EventTarget: { addEventListener, removeEventListener } } = require_event_target();
	var { format, parse } = require_extension();
	var { toBuffer } = require_buffer_util();
	var closeTimeout = 3e4;
	var kAborted = Symbol("kAborted");
	var protocolVersions = [8, 13];
	var readyStates = [
		"CONNECTING",
		"OPEN",
		"CLOSING",
		"CLOSED"
	];
	var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
	/**
	* Class representing a WebSocket.
	*
	* @extends EventEmitter
	*/
	var WebSocket = class WebSocket extends EventEmitter {
		/**
		* Create a new `WebSocket`.
		*
		* @param {(String|URL)} address The URL to which to connect
		* @param {(String|String[])} [protocols] The subprotocols
		* @param {Object} [options] Connection options
		*/
		constructor(address, protocols, options) {
			super();
			this._binaryType = BINARY_TYPES[0];
			this._closeCode = 1006;
			this._closeFrameReceived = false;
			this._closeFrameSent = false;
			this._closeMessage = EMPTY_BUFFER;
			this._closeTimer = null;
			this._errorEmitted = false;
			this._extensions = {};
			this._paused = false;
			this._protocol = "";
			this._readyState = WebSocket.CONNECTING;
			this._receiver = null;
			this._sender = null;
			this._socket = null;
			if (address !== null) {
				this._bufferedAmount = 0;
				this._isServer = false;
				this._redirects = 0;
				if (protocols === void 0) protocols = [];
				else if (!Array.isArray(protocols)) {
					if (typeof protocols === "object" && protocols !== null) {
						options = protocols;
						protocols = [];
					} else protocols = [protocols];
				}
				initAsClient(this, address, protocols, options);
			} else {
				this._autoPong = options.autoPong;
				this._isServer = true;
			}
		}
		/**
		* For historical reasons, the custom "nodebuffer" type is used by the default
		* instead of "blob".
		*
		* @type {String}
		*/
		get binaryType() {
			return this._binaryType;
		}
		set binaryType(type) {
			if (!BINARY_TYPES.includes(type)) return;
			this._binaryType = type;
			if (this._receiver) this._receiver._binaryType = type;
		}
		/**
		* @type {Number}
		*/
		get bufferedAmount() {
			if (!this._socket) return this._bufferedAmount;
			return this._socket._writableState.length + this._sender._bufferedBytes;
		}
		/**
		* @type {String}
		*/
		get extensions() {
			return Object.keys(this._extensions).join();
		}
		/**
		* @type {Boolean}
		*/
		get isPaused() {
			return this._paused;
		}
		/**
		* @type {Function}
		*/
		/* istanbul ignore next */
		get onclose() {
			return null;
		}
		/**
		* @type {Function}
		*/
		/* istanbul ignore next */
		get onerror() {
			return null;
		}
		/**
		* @type {Function}
		*/
		/* istanbul ignore next */
		get onopen() {
			return null;
		}
		/**
		* @type {Function}
		*/
		/* istanbul ignore next */
		get onmessage() {
			return null;
		}
		/**
		* @type {String}
		*/
		get protocol() {
			return this._protocol;
		}
		/**
		* @type {Number}
		*/
		get readyState() {
			return this._readyState;
		}
		/**
		* @type {String}
		*/
		get url() {
			return this._url;
		}
		/**
		* Set up the socket and the internal resources.
		*
		* @param {Duplex} socket The network socket between the server and client
		* @param {Buffer} head The first packet of the upgraded stream
		* @param {Object} options Options object
		* @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
		*     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
		*     multiple times in the same tick
		* @param {Function} [options.generateMask] The function used to generate the
		*     masking key
		* @param {Number} [options.maxPayload=0] The maximum allowed message size
		* @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
		*     not to skip UTF-8 validation for text and close messages
		* @private
		*/
		setSocket(socket, head, options) {
			const receiver = new Receiver({
				allowSynchronousEvents: options.allowSynchronousEvents,
				binaryType: this.binaryType,
				extensions: this._extensions,
				isServer: this._isServer,
				maxPayload: options.maxPayload,
				skipUTF8Validation: options.skipUTF8Validation
			});
			const sender = new Sender(socket, this._extensions, options.generateMask);
			this._receiver = receiver;
			this._sender = sender;
			this._socket = socket;
			receiver[kWebSocket] = this;
			sender[kWebSocket] = this;
			socket[kWebSocket] = this;
			receiver.on("conclude", receiverOnConclude);
			receiver.on("drain", receiverOnDrain);
			receiver.on("error", receiverOnError);
			receiver.on("message", receiverOnMessage);
			receiver.on("ping", receiverOnPing);
			receiver.on("pong", receiverOnPong);
			sender.onerror = senderOnError;
			if (socket.setTimeout) socket.setTimeout(0);
			if (socket.setNoDelay) socket.setNoDelay();
			if (head.length > 0) socket.unshift(head);
			socket.on("close", socketOnClose);
			socket.on("data", socketOnData);
			socket.on("end", socketOnEnd);
			socket.on("error", socketOnError);
			this._readyState = WebSocket.OPEN;
			this.emit("open");
		}
		/**
		* Emit the `'close'` event.
		*
		* @private
		*/
		emitClose() {
			if (!this._socket) {
				this._readyState = WebSocket.CLOSED;
				this.emit("close", this._closeCode, this._closeMessage);
				return;
			}
			if (this._extensions[PerMessageDeflate.extensionName]) this._extensions[PerMessageDeflate.extensionName].cleanup();
			this._receiver.removeAllListeners();
			this._readyState = WebSocket.CLOSED;
			this.emit("close", this._closeCode, this._closeMessage);
		}
		/**
		* Start a closing handshake.
		*
		*          +----------+   +-----------+   +----------+
		*     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
		*    |     +----------+   +-----------+   +----------+     |
		*          +----------+   +-----------+         |
		* CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
		*          +----------+   +-----------+   |
		*    |           |                        |   +---+        |
		*                +------------------------+-->|fin| - - - -
		*    |         +---+                      |   +---+
		*     - - - - -|fin|<---------------------+
		*              +---+
		*
		* @param {Number} [code] Status code explaining why the connection is closing
		* @param {(String|Buffer)} [data] The reason why the connection is
		*     closing
		* @public
		*/
		close(code, data) {
			if (this.readyState === WebSocket.CLOSED) return;
			if (this.readyState === WebSocket.CONNECTING) {
				abortHandshake(this, this._req, "WebSocket was closed before the connection was established");
				return;
			}
			if (this.readyState === WebSocket.CLOSING) {
				if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) this._socket.end();
				return;
			}
			this._readyState = WebSocket.CLOSING;
			this._sender.close(code, data, !this._isServer, (err) => {
				if (err) return;
				this._closeFrameSent = true;
				if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) this._socket.end();
			});
			setCloseTimer(this);
		}
		/**
		* Pause the socket.
		*
		* @public
		*/
		pause() {
			if (this.readyState === WebSocket.CONNECTING || this.readyState === WebSocket.CLOSED) return;
			this._paused = true;
			this._socket.pause();
		}
		/**
		* Send a ping.
		*
		* @param {*} [data] The data to send
		* @param {Boolean} [mask] Indicates whether or not to mask `data`
		* @param {Function} [cb] Callback which is executed when the ping is sent
		* @public
		*/
		ping(data, mask, cb) {
			if (this.readyState === WebSocket.CONNECTING) throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
			if (typeof data === "function") {
				cb = data;
				data = mask = void 0;
			} else if (typeof mask === "function") {
				cb = mask;
				mask = void 0;
			}
			if (typeof data === "number") data = data.toString();
			if (this.readyState !== WebSocket.OPEN) {
				sendAfterClose(this, data, cb);
				return;
			}
			if (mask === void 0) mask = !this._isServer;
			this._sender.ping(data || EMPTY_BUFFER, mask, cb);
		}
		/**
		* Send a pong.
		*
		* @param {*} [data] The data to send
		* @param {Boolean} [mask] Indicates whether or not to mask `data`
		* @param {Function} [cb] Callback which is executed when the pong is sent
		* @public
		*/
		pong(data, mask, cb) {
			if (this.readyState === WebSocket.CONNECTING) throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
			if (typeof data === "function") {
				cb = data;
				data = mask = void 0;
			} else if (typeof mask === "function") {
				cb = mask;
				mask = void 0;
			}
			if (typeof data === "number") data = data.toString();
			if (this.readyState !== WebSocket.OPEN) {
				sendAfterClose(this, data, cb);
				return;
			}
			if (mask === void 0) mask = !this._isServer;
			this._sender.pong(data || EMPTY_BUFFER, mask, cb);
		}
		/**
		* Resume the socket.
		*
		* @public
		*/
		resume() {
			if (this.readyState === WebSocket.CONNECTING || this.readyState === WebSocket.CLOSED) return;
			this._paused = false;
			if (!this._receiver._writableState.needDrain) this._socket.resume();
		}
		/**
		* Send a data message.
		*
		* @param {*} data The message to send
		* @param {Object} [options] Options object
		* @param {Boolean} [options.binary] Specifies whether `data` is binary or
		*     text
		* @param {Boolean} [options.compress] Specifies whether or not to compress
		*     `data`
		* @param {Boolean} [options.fin=true] Specifies whether the fragment is the
		*     last one
		* @param {Boolean} [options.mask] Specifies whether or not to mask `data`
		* @param {Function} [cb] Callback which is executed when data is written out
		* @public
		*/
		send(data, options, cb) {
			if (this.readyState === WebSocket.CONNECTING) throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
			if (typeof options === "function") {
				cb = options;
				options = {};
			}
			if (typeof data === "number") data = data.toString();
			if (this.readyState !== WebSocket.OPEN) {
				sendAfterClose(this, data, cb);
				return;
			}
			const opts = {
				binary: typeof data !== "string",
				mask: !this._isServer,
				compress: true,
				fin: true,
				...options
			};
			if (!this._extensions[PerMessageDeflate.extensionName]) opts.compress = false;
			this._sender.send(data || EMPTY_BUFFER, opts, cb);
		}
		/**
		* Forcibly close the connection.
		*
		* @public
		*/
		terminate() {
			if (this.readyState === WebSocket.CLOSED) return;
			if (this.readyState === WebSocket.CONNECTING) {
				abortHandshake(this, this._req, "WebSocket was closed before the connection was established");
				return;
			}
			if (this._socket) {
				this._readyState = WebSocket.CLOSING;
				this._socket.destroy();
			}
		}
	};
	/**
	* @constant {Number} CONNECTING
	* @memberof WebSocket
	*/
	Object.defineProperty(WebSocket, "CONNECTING", {
		enumerable: true,
		value: readyStates.indexOf("CONNECTING")
	});
	/**
	* @constant {Number} CONNECTING
	* @memberof WebSocket.prototype
	*/
	Object.defineProperty(WebSocket.prototype, "CONNECTING", {
		enumerable: true,
		value: readyStates.indexOf("CONNECTING")
	});
	/**
	* @constant {Number} OPEN
	* @memberof WebSocket
	*/
	Object.defineProperty(WebSocket, "OPEN", {
		enumerable: true,
		value: readyStates.indexOf("OPEN")
	});
	/**
	* @constant {Number} OPEN
	* @memberof WebSocket.prototype
	*/
	Object.defineProperty(WebSocket.prototype, "OPEN", {
		enumerable: true,
		value: readyStates.indexOf("OPEN")
	});
	/**
	* @constant {Number} CLOSING
	* @memberof WebSocket
	*/
	Object.defineProperty(WebSocket, "CLOSING", {
		enumerable: true,
		value: readyStates.indexOf("CLOSING")
	});
	/**
	* @constant {Number} CLOSING
	* @memberof WebSocket.prototype
	*/
	Object.defineProperty(WebSocket.prototype, "CLOSING", {
		enumerable: true,
		value: readyStates.indexOf("CLOSING")
	});
	/**
	* @constant {Number} CLOSED
	* @memberof WebSocket
	*/
	Object.defineProperty(WebSocket, "CLOSED", {
		enumerable: true,
		value: readyStates.indexOf("CLOSED")
	});
	/**
	* @constant {Number} CLOSED
	* @memberof WebSocket.prototype
	*/
	Object.defineProperty(WebSocket.prototype, "CLOSED", {
		enumerable: true,
		value: readyStates.indexOf("CLOSED")
	});
	[
		"binaryType",
		"bufferedAmount",
		"extensions",
		"isPaused",
		"protocol",
		"readyState",
		"url"
	].forEach((property) => {
		Object.defineProperty(WebSocket.prototype, property, { enumerable: true });
	});
	[
		"open",
		"error",
		"close",
		"message"
	].forEach((method) => {
		Object.defineProperty(WebSocket.prototype, `on${method}`, {
			enumerable: true,
			get() {
				for (const listener of this.listeners(method)) if (listener[kForOnEventAttribute]) return listener[kListener];
				return null;
			},
			set(handler) {
				for (const listener of this.listeners(method)) if (listener[kForOnEventAttribute]) {
					this.removeListener(method, listener);
					break;
				}
				if (typeof handler !== "function") return;
				this.addEventListener(method, handler, { [kForOnEventAttribute]: true });
			}
		});
	});
	WebSocket.prototype.addEventListener = addEventListener;
	WebSocket.prototype.removeEventListener = removeEventListener;
	module.exports = WebSocket;
	/**
	* Initialize a WebSocket client.
	*
	* @param {WebSocket} websocket The client to initialize
	* @param {(String|URL)} address The URL to which to connect
	* @param {Array} protocols The subprotocols
	* @param {Object} [options] Connection options
	* @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether any
	*     of the `'message'`, `'ping'`, and `'pong'` events can be emitted multiple
	*     times in the same tick
	* @param {Boolean} [options.autoPong=true] Specifies whether or not to
	*     automatically send a pong in response to a ping
	* @param {Function} [options.finishRequest] A function which can be used to
	*     customize the headers of each http request before it is sent
	* @param {Boolean} [options.followRedirects=false] Whether or not to follow
	*     redirects
	* @param {Function} [options.generateMask] The function used to generate the
	*     masking key
	* @param {Number} [options.handshakeTimeout] Timeout in milliseconds for the
	*     handshake request
	* @param {Number} [options.maxPayload=104857600] The maximum allowed message
	*     size
	* @param {Number} [options.maxRedirects=10] The maximum number of redirects
	*     allowed
	* @param {String} [options.origin] Value of the `Origin` or
	*     `Sec-WebSocket-Origin` header
	* @param {(Boolean|Object)} [options.perMessageDeflate=true] Enable/disable
	*     permessage-deflate
	* @param {Number} [options.protocolVersion=13] Value of the
	*     `Sec-WebSocket-Version` header
	* @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
	*     not to skip UTF-8 validation for text and close messages
	* @private
	*/
	function initAsClient(websocket, address, protocols, options) {
		const opts = {
			allowSynchronousEvents: true,
			autoPong: true,
			protocolVersion: protocolVersions[1],
			maxPayload: 0x6400000,
			skipUTF8Validation: false,
			perMessageDeflate: true,
			followRedirects: false,
			maxRedirects: 10,
			...options,
			socketPath: void 0,
			hostname: void 0,
			protocol: void 0,
			timeout: void 0,
			method: "GET",
			host: void 0,
			path: void 0,
			port: void 0
		};
		websocket._autoPong = opts.autoPong;
		if (!protocolVersions.includes(opts.protocolVersion)) throw new RangeError(`Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`);
		let parsedUrl;
		if (address instanceof URL) parsedUrl = address;
		else try {
			parsedUrl = new URL(address);
		} catch (e) {
			throw new SyntaxError(`Invalid URL: ${address}`);
		}
		if (parsedUrl.protocol === "http:") parsedUrl.protocol = "ws:";
		else if (parsedUrl.protocol === "https:") parsedUrl.protocol = "wss:";
		websocket._url = parsedUrl.href;
		const isSecure = parsedUrl.protocol === "wss:";
		const isIpcUrl = parsedUrl.protocol === "ws+unix:";
		let invalidUrlMessage;
		if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) invalidUrlMessage = "The URL's protocol must be one of \"ws:\", \"wss:\", \"http:\", \"https:\", or \"ws+unix:\"";
		else if (isIpcUrl && !parsedUrl.pathname) invalidUrlMessage = "The URL's pathname is empty";
		else if (parsedUrl.hash) invalidUrlMessage = "The URL contains a fragment identifier";
		if (invalidUrlMessage) {
			const err = new SyntaxError(invalidUrlMessage);
			if (websocket._redirects === 0) throw err;
			else {
				emitErrorAndClose(websocket, err);
				return;
			}
		}
		const defaultPort = isSecure ? 443 : 80;
		const key = randomBytes(16).toString("base64");
		const request = isSecure ? https.request : http.request;
		const protocolSet = /* @__PURE__ */ new Set();
		let perMessageDeflate;
		opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
		opts.defaultPort = opts.defaultPort || defaultPort;
		opts.port = parsedUrl.port || defaultPort;
		opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
		opts.headers = {
			...opts.headers,
			"Sec-WebSocket-Version": opts.protocolVersion,
			"Sec-WebSocket-Key": key,
			Connection: "Upgrade",
			Upgrade: "websocket"
		};
		opts.path = parsedUrl.pathname + parsedUrl.search;
		opts.timeout = opts.handshakeTimeout;
		if (opts.perMessageDeflate) {
			perMessageDeflate = new PerMessageDeflate(opts.perMessageDeflate !== true ? opts.perMessageDeflate : {}, false, opts.maxPayload);
			opts.headers["Sec-WebSocket-Extensions"] = format({ [PerMessageDeflate.extensionName]: perMessageDeflate.offer() });
		}
		if (protocols.length) {
			for (const protocol of protocols) {
				if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) throw new SyntaxError("An invalid or duplicated subprotocol was specified");
				protocolSet.add(protocol);
			}
			opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
		}
		if (opts.origin) {
			if (opts.protocolVersion < 13) opts.headers["Sec-WebSocket-Origin"] = opts.origin;
			else opts.headers.Origin = opts.origin;
		}
		if (parsedUrl.username || parsedUrl.password) opts.auth = `${parsedUrl.username}:${parsedUrl.password}`;
		if (isIpcUrl) {
			const parts = opts.path.split(":");
			opts.socketPath = parts[0];
			opts.path = parts[1];
		}
		let req;
		if (opts.followRedirects) {
			if (websocket._redirects === 0) {
				websocket._originalIpc = isIpcUrl;
				websocket._originalSecure = isSecure;
				websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
				const headers = options && options.headers;
				options = {
					...options,
					headers: {}
				};
				if (headers) for (const [key, value] of Object.entries(headers)) options.headers[key.toLowerCase()] = value;
			} else if (websocket.listenerCount("redirect") === 0) {
				const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
				if (!isSameHost || websocket._originalSecure && !isSecure) {
					delete opts.headers.authorization;
					delete opts.headers.cookie;
					if (!isSameHost) delete opts.headers.host;
					opts.auth = void 0;
				}
			}
			if (opts.auth && !options.headers.authorization) options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
			req = websocket._req = request(opts);
			if (websocket._redirects) websocket.emit("redirect", websocket.url, req);
		} else req = websocket._req = request(opts);
		if (opts.timeout) req.on("timeout", () => {
			abortHandshake(websocket, req, "Opening handshake has timed out");
		});
		req.on("error", (err) => {
			if (req === null || req[kAborted]) return;
			req = websocket._req = null;
			emitErrorAndClose(websocket, err);
		});
		req.on("response", (res) => {
			const location = res.headers.location;
			const statusCode = res.statusCode;
			if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
				if (++websocket._redirects > opts.maxRedirects) {
					abortHandshake(websocket, req, "Maximum redirects exceeded");
					return;
				}
				req.abort();
				let addr;
				try {
					addr = new URL(location, address);
				} catch (e) {
					emitErrorAndClose(websocket, /* @__PURE__ */ new SyntaxError(`Invalid URL: ${location}`));
					return;
				}
				initAsClient(websocket, addr, protocols, options);
			} else if (!websocket.emit("unexpected-response", req, res)) abortHandshake(websocket, req, `Unexpected server response: ${res.statusCode}`);
		});
		req.on("upgrade", (res, socket, head) => {
			websocket.emit("upgrade", res);
			if (websocket.readyState !== WebSocket.CONNECTING) return;
			req = websocket._req = null;
			const upgrade = res.headers.upgrade;
			if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
				abortHandshake(websocket, socket, "Invalid Upgrade header");
				return;
			}
			const digest = createHash("sha1").update(key + GUID).digest("base64");
			if (res.headers["sec-websocket-accept"] !== digest) {
				abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
				return;
			}
			const serverProt = res.headers["sec-websocket-protocol"];
			let protError;
			if (serverProt !== void 0) {
				if (!protocolSet.size) protError = "Server sent a subprotocol but none was requested";
				else if (!protocolSet.has(serverProt)) protError = "Server sent an invalid subprotocol";
			} else if (protocolSet.size) protError = "Server sent no subprotocol";
			if (protError) {
				abortHandshake(websocket, socket, protError);
				return;
			}
			if (serverProt) websocket._protocol = serverProt;
			const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
			if (secWebSocketExtensions !== void 0) {
				if (!perMessageDeflate) {
					abortHandshake(websocket, socket, "Server sent a Sec-WebSocket-Extensions header but no extension was requested");
					return;
				}
				let extensions;
				try {
					extensions = parse(secWebSocketExtensions);
				} catch (err) {
					abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Extensions header");
					return;
				}
				const extensionNames = Object.keys(extensions);
				if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate.extensionName) {
					abortHandshake(websocket, socket, "Server indicated an extension that was not requested");
					return;
				}
				try {
					perMessageDeflate.accept(extensions[PerMessageDeflate.extensionName]);
				} catch (err) {
					abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Extensions header");
					return;
				}
				websocket._extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
			}
			websocket.setSocket(socket, head, {
				allowSynchronousEvents: opts.allowSynchronousEvents,
				generateMask: opts.generateMask,
				maxPayload: opts.maxPayload,
				skipUTF8Validation: opts.skipUTF8Validation
			});
		});
		if (opts.finishRequest) opts.finishRequest(req, websocket);
		else req.end();
	}
	/**
	* Emit the `'error'` and `'close'` events.
	*
	* @param {WebSocket} websocket The WebSocket instance
	* @param {Error} The error to emit
	* @private
	*/
	function emitErrorAndClose(websocket, err) {
		websocket._readyState = WebSocket.CLOSING;
		websocket._errorEmitted = true;
		websocket.emit("error", err);
		websocket.emitClose();
	}
	/**
	* Create a `net.Socket` and initiate a connection.
	*
	* @param {Object} options Connection options
	* @return {net.Socket} The newly created socket used to start the connection
	* @private
	*/
	function netConnect(options) {
		options.path = options.socketPath;
		return net.connect(options);
	}
	/**
	* Create a `tls.TLSSocket` and initiate a connection.
	*
	* @param {Object} options Connection options
	* @return {tls.TLSSocket} The newly created socket used to start the connection
	* @private
	*/
	function tlsConnect(options) {
		options.path = void 0;
		if (!options.servername && options.servername !== "") options.servername = net.isIP(options.host) ? "" : options.host;
		return tls.connect(options);
	}
	/**
	* Abort the handshake and emit an error.
	*
	* @param {WebSocket} websocket The WebSocket instance
	* @param {(http.ClientRequest|net.Socket|tls.Socket)} stream The request to
	*     abort or the socket to destroy
	* @param {String} message The error message
	* @private
	*/
	function abortHandshake(websocket, stream, message) {
		websocket._readyState = WebSocket.CLOSING;
		const err = new Error(message);
		Error.captureStackTrace(err, abortHandshake);
		if (stream.setHeader) {
			stream[kAborted] = true;
			stream.abort();
			if (stream.socket && !stream.socket.destroyed) stream.socket.destroy();
			process.nextTick(emitErrorAndClose, websocket, err);
		} else {
			stream.destroy(err);
			stream.once("error", websocket.emit.bind(websocket, "error"));
			stream.once("close", websocket.emitClose.bind(websocket));
		}
	}
	/**
	* Handle cases where the `ping()`, `pong()`, or `send()` methods are called
	* when the `readyState` attribute is `CLOSING` or `CLOSED`.
	*
	* @param {WebSocket} websocket The WebSocket instance
	* @param {*} [data] The data to send
	* @param {Function} [cb] Callback
	* @private
	*/
	function sendAfterClose(websocket, data, cb) {
		if (data) {
			const length = isBlob(data) ? data.size : toBuffer(data).length;
			if (websocket._socket) websocket._sender._bufferedBytes += length;
			else websocket._bufferedAmount += length;
		}
		if (cb) {
			const err = /* @__PURE__ */ new Error(`WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`);
			process.nextTick(cb, err);
		}
	}
	/**
	* The listener of the `Receiver` `'conclude'` event.
	*
	* @param {Number} code The status code
	* @param {Buffer} reason The reason for closing
	* @private
	*/
	function receiverOnConclude(code, reason) {
		const websocket = this[kWebSocket];
		websocket._closeFrameReceived = true;
		websocket._closeMessage = reason;
		websocket._closeCode = code;
		if (websocket._socket[kWebSocket] === void 0) return;
		websocket._socket.removeListener("data", socketOnData);
		process.nextTick(resume, websocket._socket);
		if (code === 1005) websocket.close();
		else websocket.close(code, reason);
	}
	/**
	* The listener of the `Receiver` `'drain'` event.
	*
	* @private
	*/
	function receiverOnDrain() {
		const websocket = this[kWebSocket];
		if (!websocket.isPaused) websocket._socket.resume();
	}
	/**
	* The listener of the `Receiver` `'error'` event.
	*
	* @param {(RangeError|Error)} err The emitted error
	* @private
	*/
	function receiverOnError(err) {
		const websocket = this[kWebSocket];
		if (websocket._socket[kWebSocket] !== void 0) {
			websocket._socket.removeListener("data", socketOnData);
			process.nextTick(resume, websocket._socket);
			websocket.close(err[kStatusCode]);
		}
		if (!websocket._errorEmitted) {
			websocket._errorEmitted = true;
			websocket.emit("error", err);
		}
	}
	/**
	* The listener of the `Receiver` `'finish'` event.
	*
	* @private
	*/
	function receiverOnFinish() {
		this[kWebSocket].emitClose();
	}
	/**
	* The listener of the `Receiver` `'message'` event.
	*
	* @param {Buffer|ArrayBuffer|Buffer[])} data The message
	* @param {Boolean} isBinary Specifies whether the message is binary or not
	* @private
	*/
	function receiverOnMessage(data, isBinary) {
		this[kWebSocket].emit("message", data, isBinary);
	}
	/**
	* The listener of the `Receiver` `'ping'` event.
	*
	* @param {Buffer} data The data included in the ping frame
	* @private
	*/
	function receiverOnPing(data) {
		const websocket = this[kWebSocket];
		if (websocket._autoPong) websocket.pong(data, !this._isServer, NOOP);
		websocket.emit("ping", data);
	}
	/**
	* The listener of the `Receiver` `'pong'` event.
	*
	* @param {Buffer} data The data included in the pong frame
	* @private
	*/
	function receiverOnPong(data) {
		this[kWebSocket].emit("pong", data);
	}
	/**
	* Resume a readable stream
	*
	* @param {Readable} stream The readable stream
	* @private
	*/
	function resume(stream) {
		stream.resume();
	}
	/**
	* The `Sender` error event handler.
	*
	* @param {Error} The error
	* @private
	*/
	function senderOnError(err) {
		const websocket = this[kWebSocket];
		if (websocket.readyState === WebSocket.CLOSED) return;
		if (websocket.readyState === WebSocket.OPEN) {
			websocket._readyState = WebSocket.CLOSING;
			setCloseTimer(websocket);
		}
		this._socket.end();
		if (!websocket._errorEmitted) {
			websocket._errorEmitted = true;
			websocket.emit("error", err);
		}
	}
	/**
	* Set a timer to destroy the underlying raw socket of a WebSocket.
	*
	* @param {WebSocket} websocket The WebSocket instance
	* @private
	*/
	function setCloseTimer(websocket) {
		websocket._closeTimer = setTimeout(websocket._socket.destroy.bind(websocket._socket), closeTimeout);
	}
	/**
	* The listener of the socket `'close'` event.
	*
	* @private
	*/
	function socketOnClose() {
		const websocket = this[kWebSocket];
		this.removeListener("close", socketOnClose);
		this.removeListener("data", socketOnData);
		this.removeListener("end", socketOnEnd);
		websocket._readyState = WebSocket.CLOSING;
		let chunk;
		if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && (chunk = websocket._socket.read()) !== null) websocket._receiver.write(chunk);
		websocket._receiver.end();
		this[kWebSocket] = void 0;
		clearTimeout(websocket._closeTimer);
		if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) websocket.emitClose();
		else {
			websocket._receiver.on("error", receiverOnFinish);
			websocket._receiver.on("finish", receiverOnFinish);
		}
	}
	/**
	* The listener of the socket `'data'` event.
	*
	* @param {Buffer} chunk A chunk of data
	* @private
	*/
	function socketOnData(chunk) {
		if (!this[kWebSocket]._receiver.write(chunk)) this.pause();
	}
	/**
	* The listener of the socket `'end'` event.
	*
	* @private
	*/
	function socketOnEnd() {
		const websocket = this[kWebSocket];
		websocket._readyState = WebSocket.CLOSING;
		websocket._receiver.end();
		this.end();
	}
	/**
	* The listener of the socket `'error'` event.
	*
	* @private
	*/
	function socketOnError() {
		const websocket = this[kWebSocket];
		this.removeListener("error", socketOnError);
		this.on("error", NOOP);
		if (websocket) {
			websocket._readyState = WebSocket.CLOSING;
			this.destroy();
		}
	}
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/stream.js
var require_stream = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	require_websocket();
	var { Duplex } = __require("stream");
	/**
	* Emits the `'close'` event on a stream.
	*
	* @param {Duplex} stream The stream.
	* @private
	*/
	function emitClose(stream) {
		stream.emit("close");
	}
	/**
	* The listener of the `'end'` event.
	*
	* @private
	*/
	function duplexOnEnd() {
		if (!this.destroyed && this._writableState.finished) this.destroy();
	}
	/**
	* The listener of the `'error'` event.
	*
	* @param {Error} err The error
	* @private
	*/
	function duplexOnError(err) {
		this.removeListener("error", duplexOnError);
		this.destroy();
		if (this.listenerCount("error") === 0) this.emit("error", err);
	}
	/**
	* Wraps a `WebSocket` in a duplex stream.
	*
	* @param {WebSocket} ws The `WebSocket` to wrap
	* @param {Object} [options] The options for the `Duplex` constructor
	* @return {Duplex} The duplex stream
	* @public
	*/
	function createWebSocketStream(ws, options) {
		let terminateOnDestroy = true;
		const duplex = new Duplex({
			...options,
			autoDestroy: false,
			emitClose: false,
			objectMode: false,
			writableObjectMode: false
		});
		ws.on("message", function message(msg, isBinary) {
			const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
			if (!duplex.push(data)) ws.pause();
		});
		ws.once("error", function error(err) {
			if (duplex.destroyed) return;
			terminateOnDestroy = false;
			duplex.destroy(err);
		});
		ws.once("close", function close() {
			if (duplex.destroyed) return;
			duplex.push(null);
		});
		duplex._destroy = function(err, callback) {
			if (ws.readyState === ws.CLOSED) {
				callback(err);
				process.nextTick(emitClose, duplex);
				return;
			}
			let called = false;
			ws.once("error", function error(err) {
				called = true;
				callback(err);
			});
			ws.once("close", function close() {
				if (!called) callback(err);
				process.nextTick(emitClose, duplex);
			});
			if (terminateOnDestroy) ws.terminate();
		};
		duplex._final = function(callback) {
			if (ws.readyState === ws.CONNECTING) {
				ws.once("open", function open() {
					duplex._final(callback);
				});
				return;
			}
			if (ws._socket === null) return;
			if (ws._socket._writableState.finished) {
				callback();
				if (duplex._readableState.endEmitted) duplex.destroy();
			} else {
				ws._socket.once("finish", function finish() {
					callback();
				});
				ws.close();
			}
		};
		duplex._read = function() {
			if (ws.isPaused) ws.resume();
		};
		duplex._write = function(chunk, encoding, callback) {
			if (ws.readyState === ws.CONNECTING) {
				ws.once("open", function open() {
					duplex._write(chunk, encoding, callback);
				});
				return;
			}
			ws.send(chunk, callback);
		};
		duplex.on("end", duplexOnEnd);
		duplex.on("error", duplexOnError);
		return duplex;
	}
	module.exports = createWebSocketStream;
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/subprotocol.js
var require_subprotocol = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var { tokenChars } = require_validation();
	/**
	* Parses the `Sec-WebSocket-Protocol` header into a set of subprotocol names.
	*
	* @param {String} header The field value of the header
	* @return {Set} The subprotocol names
	* @public
	*/
	function parse(header) {
		const protocols = /* @__PURE__ */ new Set();
		let start = -1;
		let end = -1;
		let i = 0;
		for (; i < header.length; i++) {
			const code = header.charCodeAt(i);
			if (end === -1 && tokenChars[code] === 1) {
				if (start === -1) start = i;
			} else if (i !== 0 && (code === 32 || code === 9)) {
				if (end === -1 && start !== -1) end = i;
			} else if (code === 44) {
				if (start === -1) throw new SyntaxError(`Unexpected character at index ${i}`);
				if (end === -1) end = i;
				const protocol = header.slice(start, end);
				if (protocols.has(protocol)) throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
				protocols.add(protocol);
				start = end = -1;
			} else throw new SyntaxError(`Unexpected character at index ${i}`);
		}
		if (start === -1 || end !== -1) throw new SyntaxError("Unexpected end of input");
		const protocol = header.slice(start, i);
		if (protocols.has(protocol)) throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
		protocols.add(protocol);
		return protocols;
	}
	module.exports = { parse };
}));
// node_modules/.pnpm/ws@8.18.3/node_modules/ws/lib/websocket-server.js
var require_websocket_server = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var EventEmitter = __require("events");
	var http = __require("http");
	var { Duplex } = __require("stream");
	var { createHash } = __require("crypto");
	var extension = require_extension();
	var PerMessageDeflate = require_permessage_deflate();
	var subprotocol = require_subprotocol();
	var WebSocket = require_websocket();
	var { GUID, kWebSocket } = require_constants();
	var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
	var RUNNING = 0;
	var CLOSING = 1;
	var CLOSED = 2;
	/**
	* Class representing a WebSocket server.
	*
	* @extends EventEmitter
	*/
	var WebSocketServer = class extends EventEmitter {
		/**
		* Create a `WebSocketServer` instance.
		*
		* @param {Object} options Configuration options
		* @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
		*     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
		*     multiple times in the same tick
		* @param {Boolean} [options.autoPong=true] Specifies whether or not to
		*     automatically send a pong in response to a ping
		* @param {Number} [options.backlog=511] The maximum length of the queue of
		*     pending connections
		* @param {Boolean} [options.clientTracking=true] Specifies whether or not to
		*     track clients
		* @param {Function} [options.handleProtocols] A hook to handle protocols
		* @param {String} [options.host] The hostname where to bind the server
		* @param {Number} [options.maxPayload=104857600] The maximum allowed message
		*     size
		* @param {Boolean} [options.noServer=false] Enable no server mode
		* @param {String} [options.path] Accept only connections matching this path
		* @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
		*     permessage-deflate
		* @param {Number} [options.port] The port where to bind the server
		* @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
		*     server to use
		* @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
		*     not to skip UTF-8 validation for text and close messages
		* @param {Function} [options.verifyClient] A hook to reject connections
		* @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
		*     class to use. It must be the `WebSocket` class or class that extends it
		* @param {Function} [callback] A listener for the `listening` event
		*/
		constructor(options, callback) {
			super();
			options = {
				allowSynchronousEvents: true,
				autoPong: true,
				maxPayload: 0x6400000,
				skipUTF8Validation: false,
				perMessageDeflate: false,
				handleProtocols: null,
				clientTracking: true,
				verifyClient: null,
				noServer: false,
				backlog: null,
				server: null,
				host: null,
				path: null,
				port: null,
				WebSocket,
				...options
			};
			if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) throw new TypeError("One and only one of the \"port\", \"server\", or \"noServer\" options must be specified");
			if (options.port != null) {
				this._server = http.createServer((req, res) => {
					const body = http.STATUS_CODES[426];
					res.writeHead(426, {
						"Content-Length": body.length,
						"Content-Type": "text/plain"
					});
					res.end(body);
				});
				this._server.listen(options.port, options.host, options.backlog, callback);
			} else if (options.server) this._server = options.server;
			if (this._server) {
				const emitConnection = this.emit.bind(this, "connection");
				this._removeListeners = addListeners(this._server, {
					listening: this.emit.bind(this, "listening"),
					error: this.emit.bind(this, "error"),
					upgrade: (req, socket, head) => {
						this.handleUpgrade(req, socket, head, emitConnection);
					}
				});
			}
			if (options.perMessageDeflate === true) options.perMessageDeflate = {};
			if (options.clientTracking) {
				this.clients = /* @__PURE__ */ new Set();
				this._shouldEmitClose = false;
			}
			this.options = options;
			this._state = RUNNING;
		}
		/**
		* Returns the bound address, the address family name, and port of the server
		* as reported by the operating system if listening on an IP socket.
		* If the server is listening on a pipe or UNIX domain socket, the name is
		* returned as a string.
		*
		* @return {(Object|String|null)} The address of the server
		* @public
		*/
		address() {
			if (this.options.noServer) throw new Error("The server is operating in \"noServer\" mode");
			if (!this._server) return null;
			return this._server.address();
		}
		/**
		* Stop the server from accepting new connections and emit the `'close'` event
		* when all existing connections are closed.
		*
		* @param {Function} [cb] A one-time listener for the `'close'` event
		* @public
		*/
		close(cb) {
			if (this._state === CLOSED) {
				if (cb) this.once("close", () => {
					cb(/* @__PURE__ */ new Error("The server is not running"));
				});
				process.nextTick(emitClose, this);
				return;
			}
			if (cb) this.once("close", cb);
			if (this._state === CLOSING) return;
			this._state = CLOSING;
			if (this.options.noServer || this.options.server) {
				if (this._server) {
					this._removeListeners();
					this._removeListeners = this._server = null;
				}
				if (this.clients) {
					if (!this.clients.size) process.nextTick(emitClose, this);
					else this._shouldEmitClose = true;
				} else process.nextTick(emitClose, this);
			} else {
				const server = this._server;
				this._removeListeners();
				this._removeListeners = this._server = null;
				server.close(() => {
					emitClose(this);
				});
			}
		}
		/**
		* See if a given request should be handled by this server instance.
		*
		* @param {http.IncomingMessage} req Request object to inspect
		* @return {Boolean} `true` if the request is valid, else `false`
		* @public
		*/
		shouldHandle(req) {
			if (this.options.path) {
				const index = req.url.indexOf("?");
				if ((index !== -1 ? req.url.slice(0, index) : req.url) !== this.options.path) return false;
			}
			return true;
		}
		/**
		* Handle a HTTP Upgrade request.
		*
		* @param {http.IncomingMessage} req The request object
		* @param {Duplex} socket The network socket between the server and client
		* @param {Buffer} head The first packet of the upgraded stream
		* @param {Function} cb Callback
		* @public
		*/
		handleUpgrade(req, socket, head, cb) {
			socket.on("error", socketOnError);
			const key = req.headers["sec-websocket-key"];
			const upgrade = req.headers.upgrade;
			const version = +req.headers["sec-websocket-version"];
			if (req.method !== "GET") {
				abortHandshakeOrEmitwsClientError(this, req, socket, 405, "Invalid HTTP method");
				return;
			}
			if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
				abortHandshakeOrEmitwsClientError(this, req, socket, 400, "Invalid Upgrade header");
				return;
			}
			if (key === void 0 || !keyRegex.test(key)) {
				abortHandshakeOrEmitwsClientError(this, req, socket, 400, "Missing or invalid Sec-WebSocket-Key header");
				return;
			}
			if (version !== 13 && version !== 8) {
				abortHandshakeOrEmitwsClientError(this, req, socket, 400, "Missing or invalid Sec-WebSocket-Version header", { "Sec-WebSocket-Version": "13, 8" });
				return;
			}
			if (!this.shouldHandle(req)) {
				abortHandshake(socket, 400);
				return;
			}
			const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
			let protocols = /* @__PURE__ */ new Set();
			if (secWebSocketProtocol !== void 0) try {
				protocols = subprotocol.parse(secWebSocketProtocol);
			} catch (err) {
				abortHandshakeOrEmitwsClientError(this, req, socket, 400, "Invalid Sec-WebSocket-Protocol header");
				return;
			}
			const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
			const extensions = {};
			if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
				const perMessageDeflate = new PerMessageDeflate(this.options.perMessageDeflate, true, this.options.maxPayload);
				try {
					const offers = extension.parse(secWebSocketExtensions);
					if (offers[PerMessageDeflate.extensionName]) {
						perMessageDeflate.accept(offers[PerMessageDeflate.extensionName]);
						extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
					}
				} catch (err) {
					abortHandshakeOrEmitwsClientError(this, req, socket, 400, "Invalid or unacceptable Sec-WebSocket-Extensions header");
					return;
				}
			}
			if (this.options.verifyClient) {
				const info = {
					origin: req.headers[`${version === 8 ? "sec-websocket-origin" : "origin"}`],
					secure: !!(req.socket.authorized || req.socket.encrypted),
					req
				};
				if (this.options.verifyClient.length === 2) {
					this.options.verifyClient(info, (verified, code, message, headers) => {
						if (!verified) return abortHandshake(socket, code || 401, message, headers);
						this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
					});
					return;
				}
				if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
			}
			this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
		}
		/**
		* Upgrade the connection to WebSocket.
		*
		* @param {Object} extensions The accepted extensions
		* @param {String} key The value of the `Sec-WebSocket-Key` header
		* @param {Set} protocols The subprotocols
		* @param {http.IncomingMessage} req The request object
		* @param {Duplex} socket The network socket between the server and client
		* @param {Buffer} head The first packet of the upgraded stream
		* @param {Function} cb Callback
		* @throws {Error} If called more than once with the same socket
		* @private
		*/
		completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
			if (!socket.readable || !socket.writable) return socket.destroy();
			if (socket[kWebSocket]) throw new Error("server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration");
			if (this._state > RUNNING) return abortHandshake(socket, 503);
			const headers = [
				"HTTP/1.1 101 Switching Protocols",
				"Upgrade: websocket",
				"Connection: Upgrade",
				`Sec-WebSocket-Accept: ${createHash("sha1").update(key + GUID).digest("base64")}`
			];
			const ws = new this.options.WebSocket(null, void 0, this.options);
			if (protocols.size) {
				const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
				if (protocol) {
					headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
					ws._protocol = protocol;
				}
			}
			if (extensions[PerMessageDeflate.extensionName]) {
				const params = extensions[PerMessageDeflate.extensionName].params;
				const value = extension.format({ [PerMessageDeflate.extensionName]: [params] });
				headers.push(`Sec-WebSocket-Extensions: ${value}`);
				ws._extensions = extensions;
			}
			this.emit("headers", headers, req);
			socket.write(headers.concat("\r\n").join("\r\n"));
			socket.removeListener("error", socketOnError);
			ws.setSocket(socket, head, {
				allowSynchronousEvents: this.options.allowSynchronousEvents,
				maxPayload: this.options.maxPayload,
				skipUTF8Validation: this.options.skipUTF8Validation
			});
			if (this.clients) {
				this.clients.add(ws);
				ws.on("close", () => {
					this.clients.delete(ws);
					if (this._shouldEmitClose && !this.clients.size) process.nextTick(emitClose, this);
				});
			}
			cb(ws, req);
		}
	};
	module.exports = WebSocketServer;
	/**
	* Add event listeners on an `EventEmitter` using a map of <event, listener>
	* pairs.
	*
	* @param {EventEmitter} server The event emitter
	* @param {Object.<String, Function>} map The listeners to add
	* @return {Function} A function that will remove the added listeners when
	*     called
	* @private
	*/
	function addListeners(server, map) {
		for (const event of Object.keys(map)) server.on(event, map[event]);
		return function removeListeners() {
			for (const event of Object.keys(map)) server.removeListener(event, map[event]);
		};
	}
	/**
	* Emit a `'close'` event on an `EventEmitter`.
	*
	* @param {EventEmitter} server The event emitter
	* @private
	*/
	function emitClose(server) {
		server._state = CLOSED;
		server.emit("close");
	}
	/**
	* Handle socket errors.
	*
	* @private
	*/
	function socketOnError() {
		this.destroy();
	}
	/**
	* Close the connection when preconditions are not fulfilled.
	*
	* @param {Duplex} socket The socket of the upgrade request
	* @param {Number} code The HTTP response status code
	* @param {String} [message] The HTTP response body
	* @param {Object} [headers] Additional HTTP response headers
	* @private
	*/
	function abortHandshake(socket, code, message, headers) {
		message = message || http.STATUS_CODES[code];
		headers = {
			Connection: "close",
			"Content-Type": "text/html",
			"Content-Length": Buffer.byteLength(message),
			...headers
		};
		socket.once("finish", socket.destroy);
		socket.end(`HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r\n` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message);
	}
	/**
	* Emit a `'wsClientError'` event on a `WebSocketServer` if there is at least
	* one listener for it, otherwise call `abortHandshake()`.
	*
	* @param {WebSocketServer} server The WebSocket server
	* @param {http.IncomingMessage} req The request object
	* @param {Duplex} socket The socket of the upgrade request
	* @param {Number} code The HTTP response status code
	* @param {String} message The HTTP response body
	* @param {Object} [headers] The HTTP response headers
	* @private
	*/
	function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
		if (server.listenerCount("wsClientError")) {
			const err = new Error(message);
			Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
			server.emit("wsClientError", err, socket, req);
		} else abortHandshake(socket, code, message, headers);
	}
}));
require_stream();
require_receiver();
require_sender();
var import_websocket = /* @__PURE__ */ __toESM(require_websocket(), 1);
var import_websocket_server = /* @__PURE__ */ __toESM(require_websocket_server(), 1);
// src/cdp-client.js
var commandError = (method, reason) => /* @__PURE__ */ new Error(`CDP command ${method} failed: ${reason}`);
var connectCdp = async (webSocketDebuggerUrl, { commandTimeoutMs = 3e4, handshakeTimeoutMs = 1e4 } = {}) => {
	const socket = new import_websocket.default(webSocketDebuggerUrl, {
		maxPayload: 268435456,
		perMessageDeflate: false,
		handshakeTimeout: handshakeTimeoutMs
	});
	const pending = /* @__PURE__ */ new Map();
	const listeners = /* @__PURE__ */ new Set();
	const closeListeners = /* @__PURE__ */ new Set();
	let nextId = 1;
	let open = false;
	const rejectPending = (reason) => {
		for (const entry of pending.values()) {
			clearTimeout(entry.timeout);
			entry.reject(commandError(entry.method, reason));
		}
		pending.clear();
	};
	const disconnect = (reason) => {
		if (!open && pending.size === 0) return;
		open = false;
		rejectPending(reason);
		for (const listener of closeListeners) try {
			listener(reason);
		} catch {}
	};
	const sendCommand = (method, params = {}, sessionId) => {
		if (!open || socket.readyState !== import_websocket.default.OPEN) return Promise.reject(commandError(method, "connection is closed"));
		const id = nextId++;
		return new Promise((resolve, reject) => {
			const timeout = setTimeout(() => {
				pending.delete(id);
				reject(commandError(method, `timed out after ${commandTimeoutMs}ms`));
			}, commandTimeoutMs);
			timeout.unref?.();
			pending.set(id, {
				method,
				sessionId,
				resolve,
				reject,
				timeout
			});
			try {
				socket.send(JSON.stringify({
					id,
					method,
					params,
					...sessionId ? { sessionId } : {}
				}));
			} catch (error) {
				clearTimeout(timeout);
				pending.delete(id);
				reject(commandError(method, error instanceof Error ? error.message : String(error)));
			}
		});
	};
	socket.on("message", (raw) => {
		let message;
		try {
			message = JSON.parse(raw.toString("utf8"));
		} catch {
			return;
		}
		if (!message || typeof message !== "object") return;
		if (Number.isInteger(message.id)) {
			const entry = pending.get(message.id);
			if (!entry || entry.sessionId !== message.sessionId) return;
			pending.delete(message.id);
			clearTimeout(entry.timeout);
			if (message.error) entry.reject(commandError(entry.method, message.error.message || "protocol error"));
			else entry.resolve(message.result ?? {});
			return;
		}
		if (typeof message.method !== "string") return;
		for (const listener of listeners) try {
			listener({
				method: message.method,
				params: message.params ?? {},
				sessionId: message.sessionId
			});
		} catch {}
	});
	socket.on("close", () => disconnect("connection closed"));
	socket.on("error", (error) => disconnect(error instanceof Error ? error.message : "connection error"));
	await new Promise((resolve, reject) => {
		const handshakeTimer = setTimeout(() => {
			cleanup();
			try {
				socket.terminate();
			} catch {}
			reject(/* @__PURE__ */ new Error(`WebSocket opening handshake timed out after ${handshakeTimeoutMs}ms`));
		}, handshakeTimeoutMs);
		handshakeTimer.unref?.();
		const cleanup = () => {
			clearTimeout(handshakeTimer);
			socket.off("open", onOpen);
			socket.off("error", onError);
			socket.off("close", onClose);
		};
		const onOpen = () => {
			cleanup();
			open = true;
			resolve();
		};
		const onError = (error) => {
			cleanup();
			reject(error instanceof Error ? error : new Error(String(error)));
		};
		const onClose = () => {
			cleanup();
			reject(/* @__PURE__ */ new Error("CDP connection closed before opening"));
		};
		socket.once("open", onOpen);
		socket.once("error", onError);
		socket.once("close", onClose);
	});
	return {
		send: (method, params = {}) => sendCommand(method, params),
		sendSession: (sessionId, method, params = {}) => sendCommand(method, params, sessionId),
		async attach(targetId) {
			const result = await sendCommand("Target.attachToTarget", {
				targetId,
				flatten: true
			});
			if (typeof result.sessionId !== "string") throw new Error("Chrome returned no target session id");
			return result.sessionId;
		},
		onEvent(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		onClose(listener) {
			closeListeners.add(listener);
			return () => closeListeners.delete(listener);
		},
		close() {
			if (!open) return;
			disconnect("connection closed by client");
			try {
				socket.terminate();
			} catch {}
		},
		get isOpen() {
			return open && socket.readyState === import_websocket.default.OPEN;
		}
	};
};
// src/chrome-process.js
var MINIMUM_CHROME_MAJOR_VERSION = 109;
var SANDBOX_FAILURE = /No usable sandbox|Running as root without --no-sandbox|Failed to move to new namespace/;
var SYSTEM_NAMES = [
	"google-chrome",
	"google-chrome-stable",
	"chromium",
	"chromium-browser"
];
var USER_AGENT_PLATFORMS = Object.freeze({
	darwin: "Macintosh; Intel Mac OS X 10_15_7",
	linux: "X11; Linux x86_64",
	win32: "Windows NT 10.0; Win64; x64"
});
var VERSION_RESOURCE_KEY = Buffer.from("VS_VERSION_INFO\0", "utf16le");
var FIXED_FILE_INFO_SIGNATURE = 0xfeef04bd;
var executable = (candidate) => {
	try {
		fs.accessSync(candidate, process.platform === "win32" ? fs.constants.F_OK : fs.constants.X_OK);
		return true;
	} catch {
		return false;
	}
};
var systemCandidates = () => {
	if (process.platform === "darwin") return ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
	if (process.platform === "win32") return [
		process.env.PROGRAMFILES,
		process.env["PROGRAMFILES(X86)"],
		process.env.LOCALAPPDATA
	].filter(Boolean).map((root) => path.join(root, "Google", "Chrome", "Application", "chrome.exe"));
	return [
		...String(process.env.PATH || "").split(path.delimiter).filter(Boolean),
		"/usr/bin",
		"/usr/sbin",
		"/usr/local/bin",
		"/snap/bin"
	].flatMap((entry) => SYSTEM_NAMES.map((name) => path.join(entry, name)));
};
var resolveChromePath = (configuredPath) => {
	if (configuredPath) {
		if (executable(configuredPath)) return configuredPath;
		throw new Error(`config.chromePath is not an executable Chrome or Chromium binary: ${configuredPath}`);
	}
	const discovered = systemCandidates().find(executable);
	if (discovered) return discovered;
	throw new Error("Chrome or Chromium was not found. Set chromePath in config.json.");
};
var parseEndpoint = (contents) => {
	const [portLine, socketPath] = contents.split(/\r?\n/);
	const port = Number.parseInt(portLine?.trim() || "", 10);
	const suffix = socketPath?.trim() || "";
	if (!Number.isInteger(port) || !suffix.startsWith("/devtools/browser/")) return null;
	return `ws://127.0.0.1:${port}${suffix}`;
};
var wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
var windowsChromeMajor = (image) => {
	for (let key = image.indexOf(VERSION_RESOURCE_KEY); key >= 0; key = image.indexOf(VERSION_RESOURCE_KEY, key + 1)) {
		const fixed = key + 34;
		if (fixed + 12 <= image.length && image.readUInt32LE(fixed) === FIXED_FILE_INFO_SIGNATURE) return image.readUInt16LE(fixed + 10);
	}
	return null;
};
var chromeMajorVersion = async (binary) => {
	if (process.platform === "win32") return windowsChromeMajor(await fs.promises.readFile(binary));
	const { stdout } = await promisify(execFile)(binary, ["--version"], { timeout: 5e3 });
	return Number.parseInt(stdout.match(/(\d+)\.\d+\.\d+\.\d+/)?.[1] ?? "", 10);
};
var userAgentString = (platform, major) => `Mozilla/5.0 (${platform}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`;
var userAgentArgs = async (binary) => {
	const platform = USER_AGENT_PLATFORMS[process.platform];
	if (!platform) return [];
	try {
		const major = await chromeMajorVersion(binary);
		if (!(major >= MINIMUM_CHROME_MAJOR_VERSION)) return [];
		return [`--user-agent=${userAgentString(platform, major)}`];
	} catch {
		return [];
	}
};
var CLIENT_HINT_PLATFORMS = Object.freeze({
	darwin: "macOS",
	linux: "Linux",
	win32: "Windows"
});
var CLIENT_HINT_ARCHITECTURES = Object.freeze({
	arm64: {
		architecture: "arm",
		bitness: "64"
	},
	ia32: {
		architecture: "x86",
		bitness: "32"
	},
	x64: {
		architecture: "x86",
		bitness: "64"
	}
});
var userAgentOverride = ({ product, branded = false, platform = process.platform, arch = process.arch }) => {
	const userAgentPlatform = USER_AGENT_PLATFORMS[platform];
	const hintPlatform = CLIENT_HINT_PLATFORMS[platform];
	const fullVersion = String(product ?? "").match(/\/(\d+(?:\.\d+){3})$/)?.[1];
	if (!userAgentPlatform || !hintPlatform || !fullVersion) return null;
	const major = fullVersion.split(".")[0];
	if (!(Number(major) >= MINIMUM_CHROME_MAJOR_VERSION)) return null;
	const names = ["Chromium", ...branded ? ["Google Chrome"] : []];
	const { architecture = "", bitness = "" } = CLIENT_HINT_ARCHITECTURES[arch] ?? {};
	return {
		userAgent: userAgentString(userAgentPlatform, major),
		userAgentMetadata: {
			brands: [{
				brand: "Not-A.Brand",
				version: "99"
			}, ...names.map((brand) => ({
				brand,
				version: major
			}))],
			fullVersionList: [{
				brand: "Not-A.Brand",
				version: "99.0.0.0"
			}, ...names.map((brand) => ({
				brand,
				version: fullVersion
			}))],
			fullVersion,
			platform: hintPlatform,
			platformVersion: "",
			architecture,
			bitness,
			model: "",
			mobile: false,
			wow64: false
		}
	};
};
var isBrandedChrome = (binary) => /google[\\/ -]?chrome/i.test(binary);
var ignoresExtensionFlags = (versionText) => Number(/^Google Chrome (\d+)\./.exec(String(versionText).trim())?.[1]) >= 137;
var warnedAboutBrandedChrome = false;
var warnIfExtensionsIgnored = async (binary, log) => {
	if (warnedAboutBrandedChrome || process.platform === "win32") return;
	try {
		const { stdout } = await promisify(execFile)(binary, ["--version"], { timeout: 5e3 });
		if (!ignoresExtensionFlags(stdout)) return;
		warnedAboutBrandedChrome = true;
		log(`${stdout.trim()} ignores extensions loaded from config.extensions; set chromePath to a Chromium or Chrome for Testing build to use them.`);
	} catch {}
};
var keyBytes = (key) => Buffer.from(key.startsWith("-----BEGIN") ? /^-----BEGIN[\s\S]*?KEY-----([\s\S]*)-----END/.exec(key)?.[1] ?? "" : key, "base64");
var extensionId = (folder, manifest) => {
	const source = typeof manifest.key === "string" ? keyBytes(manifest.key) : process.platform === "win32" ? Buffer.from(folder.replace(/^[a-z]:/, (drive) => drive.toUpperCase()), "utf16le") : Buffer.from(folder);
	return [...crypto.createHash("sha256").update(source).digest("hex").slice(0, 32)].map((digit) => String.fromCharCode(97 + Number.parseInt(digit, 16))).join("");
};
var readExtension = (entry) => {
	if (typeof entry !== "string" || !path.isAbsolute(entry)) return { problem: "it is not an absolute path" };
	let folder;
	try {
		folder = fs.realpathSync(entry);
		if (!fs.statSync(folder).isDirectory()) return { problem: "it is not a folder" };
	} catch {
		return { problem: "it does not exist" };
	}
	if (folder.includes(",")) return { problem: "Chrome cannot load a path that contains a comma" };
	let manifest;
	try {
		manifest = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"), "utf8"));
	} catch (error) {
		if (error?.code === "ENOENT") return { problem: "it has no manifest.json" };
	}
	if (manifest === null || typeof manifest !== "object" || Array.isArray(manifest)) return {
		folder,
		id: null
	};
	const proxy = [manifest.permissions, manifest.optional_permissions].some((list) => Array.isArray(list) && list.includes("proxy"));
	return {
		folder,
		id: extensionId(folder, manifest),
		proxy
	};
};
var keptProfileProblem = ({ id, proxy }) => {
	if (!id) return "the service cannot read its manifest.json to check that it leaves Chrome's proxy alone, which projectProfiles needs";
	if (proxy) return "it asks for the \"proxy\" permission, which would take pages around the egress policy while projectProfiles is on";
};
var extensionSetup = (entries, log = console.error, { keptProfile = false } = {}) => {
	const extensions = entries.flatMap((entry) => {
		const read = readExtension(entry);
		const { problem = keptProfile ? keptProfileProblem(read) : void 0, ...extension } = read;
		const name = typeof entry === "string" && entry ? entry : JSON.stringify(entry);
		if (problem) {
			log(`Skipping extension ${name} from config.extensions: ${problem}.`);
			return [];
		}
		if (!extension.id) log(`Loading extension ${name} from config.extensions without allowing it in chat pages: the service cannot read its manifest.json as a JSON object.`);
		return [extension];
	});
	if (extensions.length === 0) return {
		args: [],
		preferences: null
	};
	const folders = extensions.map(({ folder }) => folder).join(",");
	const ids = extensions.flatMap(({ id }) => id ? [id] : []);
	return {
		args: [`--disable-extensions-except=${folders}`, `--load-extension=${folders}`],
		preferences: { extensions: { settings: Object.fromEntries(ids.map((id) => [id, { incognito: true }])) } }
	};
};
var probeVersion = async (endpoint) => {
	const cdp = await connectCdp(endpoint, { commandTimeoutMs: 5e3 });
	try {
		const version = await cdp.send("Browser.getVersion");
		const match = `${version.product ?? ""} ${version.userAgent ?? ""}`.match(/(?:Chrome|Chromium)\/(\d+)/i);
		if (!match) throw new Error("Chrome returned no recognizable major version");
		const major = Number.parseInt(match[1], 10);
		if (major < MINIMUM_CHROME_MAJOR_VERSION) throw new Error(`Chrome ${MINIMUM_CHROME_MAJOR_VERSION}+ is required, but Chrome ${major} was found`);
		return {
			...version,
			major
		};
	} finally {
		cdp.close();
	}
};
var PROFILE_PREFIX = "openchamber-server-browser-";
var removeAbandonedProfiles = async ({ platform = process.platform, root = os.tmpdir(), files = fs.promises, now = Date.now(), minAgeMs = 6e4 } = {}) => {
	if (platform !== "win32") return [];
	const removed = [];
	let entries;
	try {
		entries = await files.readdir(root, { withFileTypes: true });
	} catch {
		return removed;
	}
	for (const entry of entries) {
		if (!entry.isDirectory() || !entry.name.startsWith(PROFILE_PREFIX)) continue;
		const directory = path.join(root, entry.name);
		try {
			const { birthtimeMs } = await files.stat(directory);
			if (now - birthtimeMs < minAgeMs) continue;
			await files.rm(path.join(directory, "lockfile"), { force: true });
			await files.rm(directory, {
				recursive: true,
				force: true
			});
			removed.push(directory);
		} catch {}
	}
	return removed;
};
var waitForExit = (processToWait) => {
	if (!processToWait || processToWait.exitCode !== null || processToWait.signalCode !== null) return Promise.resolve();
	return new Promise((resolve) => processToWait.once("exit", resolve));
};
var running = (pid) => {
	try {
		process.kill(pid, 0);
		return true;
	} catch {
		return false;
	}
};
var closeStrayChrome = async (directory) => {
	const lock = path.join(directory, "SingletonLock");
	const pid = Number(/-(\d+)$/.exec(await fs.promises.readlink(lock).catch(() => ""))?.[1]);
	const endpoint = !(pid > 0) || running(pid) ? parseEndpoint(await fs.promises.readFile(path.join(directory, "DevToolsActivePort"), "utf8").catch(() => "")) : null;
	const cdp = endpoint ? await connectCdp(endpoint, {
		handshakeTimeoutMs: 500,
		commandTimeoutMs: 500
	}).catch(() => null) : null;
	if (cdp) {
		const { processInfo } = await cdp.send("SystemInfo.getProcessInfo").catch(() => null) ?? {};
		const pids = processInfo?.map(({ id }) => id) ?? (pid > 0 ? [pid] : []);
		await cdp.send("Browser.close").catch(() => {});
		cdp.close();
		const stopped = async (milliseconds) => {
			const deadline = Date.now() + milliseconds;
			while (Date.now() < deadline && pids.some(running)) await wait(50);
		};
		await stopped(2e3);
		for (const id of pids.filter(running)) try {
			process.kill(id, "SIGKILL");
		} catch {}
		await stopped(1e3);
	}
	await fs.promises.rm(path.join(directory, "DevToolsActivePort"), { force: true });
};
var prepareKeptProfile = async (directory) => {
	await fs.promises.mkdir(directory, {
		recursive: true,
		mode: 448
	});
	const stat = await fs.promises.lstat(directory);
	if (!stat.isDirectory() || process.getuid && stat.uid !== process.getuid()) throw new Error(`Cannot keep a Chrome profile in ${directory}: it is not a folder this user owns`);
	await fs.promises.chmod(directory, 448);
	await closeStrayChrome(directory);
	for (const name of ["Sessions", "Sessions_Encrypted"]) await fs.promises.rm(path.join(directory, "Default", name), {
		recursive: true,
		force: true,
		maxRetries: 3
	});
};
var closeGracefully = async (endpoint, exited) => {
	const cdp = await connectCdp(endpoint, {
		handshakeTimeoutMs: 500,
		commandTimeoutMs: 500
	}).catch(() => null);
	if (!cdp) return;
	await cdp.send("Browser.close").catch(() => {});
	await Promise.race([exited, wait(1500)]);
	cdp.close();
};
var createChromeProcess = ({ chromePath = null, extensions = [], noSandbox = false, startupTimeoutMs = 15e3, keptProfile = null, proxyServer = null } = {}) => {
	let launchPromise = null;
	let child = null;
	let profileDir = null;
	let result = null;
	let closed = false;
	const exitListeners = /* @__PURE__ */ new Set();
	const removeProfile = async () => {
		if (!profileDir) return;
		const directory = profileDir;
		profileDir = null;
		if (!keptProfile) await fs.promises.rm(directory, {
			recursive: true,
			force: true,
			maxRetries: 5
		});
	};
	const killChild = () => {
		if (!child || child.exitCode !== null || child.signalCode !== null) return;
		if (process.platform !== "win32" && Number.isInteger(child.pid)) try {
			process.kill(-child.pid, "SIGKILL");
		} catch {}
		try {
			child.kill("SIGKILL");
		} catch {}
	};
	const launch = async () => {
		const binary = resolveChromePath(chromePath);
		if (keptProfile) {
			profileDir = keptProfile;
			await prepareKeptProfile(profileDir);
		} else {
			profileDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), PROFILE_PREFIX));
			await fs.promises.chmod(profileDir, 448);
		}
		const userAgent = await userAgentArgs(binary);
		const extension = extensionSetup(extensions, console.error, { keptProfile: Boolean(keptProfile) });
		if (extension.preferences) {
			if (!keptProfile) {
				await fs.promises.mkdir(path.join(profileDir, "Default"));
				await fs.promises.writeFile(path.join(profileDir, "Default", "Preferences"), JSON.stringify(extension.preferences));
			}
			await warnIfExtensionsIgnored(binary, console.error);
		}
		if (closed) throw new Error("Chrome launch was cancelled");
		child = spawn(binary, [
			"--headless=new",
			"--disable-blink-features=AutomationControlled",
			...userAgent,
			"--webrtc-ip-handling-policy=disable_non_proxied_udp",
			"--remote-debugging-port=0",
			"--remote-debugging-address=127.0.0.1",
			`--user-data-dir=${profileDir}`,
			"--no-first-run",
			"--no-default-browser-check",
			"--disable-background-networking",
			"--disable-component-update",
			"--disable-sync",
			"--password-store=basic",
			...noSandbox ? ["--no-sandbox"] : [],
			...keptProfile ? [
				`--proxy-server=http://${proxyServer}`,
				"--proxy-bypass-list=<-loopback>",
				"--restore-last-session",
				...process.platform === "darwin" ? ["--use-mock-keychain"] : []
			] : [],
			...extension.args,
			"about:blank"
		], {
			env: { ...process.env },
			stdio: [
				"ignore",
				"ignore",
				"pipe"
			],
			detached: process.platform !== "win32",
			windowsHide: true
		});
		let stderr = "";
		let sandboxFailed = false;
		child.stderr.on("data", (chunk) => {
			if (result) return;
			stderr = `${stderr}${chunk}`.slice(-4096);
			sandboxFailed ||= SANDBOX_FAILURE.test(stderr);
		});
		child.stderr.unref();
		const stderrClosed = new Promise((resolve) => child.stderr.once("close", resolve));
		let exitError = null;
		child.once("error", (error) => {
			exitError = /* @__PURE__ */ new Error(`Chrome failed to spawn: ${error.message}`);
		});
		child.once("exit", (code, signal) => {
			if (closed) return;
			if (!result) exitError = /* @__PURE__ */ new Error(`Chrome exited during startup (code ${code ?? "null"}, signal ${signal ?? "none"})`);
			else for (const listener of exitListeners) listener({
				code,
				signal
			});
		});
		const deadline = Date.now() + startupTimeoutMs;
		const activePortPath = path.join(profileDir, "DevToolsActivePort");
		let endpoint = null;
		while (!endpoint && Date.now() < deadline) {
			if (closed) throw new Error("Chrome launch was cancelled");
			if (exitError) {
				await Promise.race([stderrClosed, wait(500)]);
				throw sandboxFailed ? new PhraseError("error.chromeSandbox") : exitError;
			}
			try {
				endpoint = parseEndpoint(await fs.promises.readFile(activePortPath, "utf8"));
			} catch {}
			if (!endpoint) await wait(40);
		}
		if (!endpoint) throw new Error("Timed out waiting for Chrome DevTools readiness");
		const version = await probeVersion(endpoint);
		if (closed) throw new Error("Chrome launch was cancelled");
		const override = userAgent.length ? userAgentOverride({
			product: version.product,
			branded: isBrandedChrome(binary)
		}) : null;
		result = {
			endpoint,
			version,
			userAgentOverride: override,
			process: child,
			profileDir
		};
		return result;
	};
	return {
		ensure() {
			if (closed) return Promise.reject(/* @__PURE__ */ new Error("Chrome process manager is closed"));
			if (result) return Promise.resolve(result);
			if (!launchPromise) launchPromise = launch().catch(async (error) => {
				killChild();
				await removeProfile();
				throw error;
			});
			return launchPromise;
		},
		async close() {
			if (closed) return;
			closed = true;
			const exited = waitForExit(child);
			if (keptProfile && result) await closeGracefully(result.endpoint, exited);
			killChild();
			await launchPromise?.catch(() => {});
			await exited;
			await removeProfile();
			child = null;
			result = null;
		},
		onExit(listener) {
			exitListeners.add(listener);
			return () => exitListeners.delete(listener);
		},
		get process() {
			return child;
		},
		get profileDir() {
			return profileDir;
		}
	};
};
// src/context-menu.js
var MENU_WORLD = "openchamber-menu";
var MENU_BINDING = "openchamberMenu";
var THEME_PROPERTIES = Object.freeze({
	elevated: "--menu-background",
	elevatedForeground: "--menu-foreground",
	border: "--menu-border",
	hover: "--menu-hover",
	muted: "--menu-muted",
	font: "--menu-font",
	radius: "--menu-radius"
});
var readMenuTheme = (value) => {
	if (!value || typeof value !== "object" || value.mode !== "light" && value.mode !== "dark") return null;
	const properties = {};
	for (const [token, property] of Object.entries(THEME_PROPERTIES)) {
		const declared = value[token];
		if (typeof declared === "string" && declared.length <= 200 && !/[;{}<>\\]/.test(declared)) properties[property] = declared;
	}
	return {
		dark: value.mode === "dark",
		properties
	};
};
function observeContextMenu() {
	const state = globalThis.__openchamberMenu ??= {};
	state.dispose?.();
	state.event = null;
	const listener = (event) => {
		if (!state.event && event.isTrusted && event.button === 2) state.event = event;
	};
	addEventListener("contextmenu", listener, true);
	const timer = setTimeout(() => state.dispose?.(), 5e3);
	state.dispose = () => {
		removeEventListener("contextmenu", listener, true);
		clearTimeout(timer);
		state.dispose = null;
	};
}
function settleContextMenu() {
	const state = globalThis.__openchamberMenu;
	const event = state?.event;
	state?.dispose?.();
	if (state) state.event = null;
	return event ? {
		handled: event.defaultPrevented,
		x: event.clientX,
		y: event.clientY
	} : null;
}
function openContextMenu({ x, y, token, binding, theme, items }) {
	const state = globalThis.__openchamberMenu ??= {};
	state.close?.();
	const report = globalThis[binding];
	const host = document.createElement("openchamber-menu");
	host.setAttribute("style", "all: initial; position: fixed; inset: 0; z-index: 2147483647; display: block;");
	for (const [property, value] of Object.entries(theme.properties)) host.style.setProperty(property, value);
	const root = host.attachShadow({ mode: "closed" });
	const style = document.createElement("style");
	style.textContent = [
		`:host { color-scheme: ${theme.dark ? "dark" : "light"}; }`,
		".menu { position: fixed; box-sizing: border-box; min-width: 180px; padding: 4px; border: 1px solid var(--menu-border, #8886); border-radius: var(--menu-radius, 8px); background: var(--menu-background, Canvas); color: var(--menu-foreground, CanvasText); font: 13px var(--menu-font, system-ui, sans-serif); box-shadow: 0 8px 24px #0004; }",
		"button { display: flex; box-sizing: border-box; width: 100%; height: 28px; align-items: center; justify-content: space-between; gap: 24px; padding: 0 10px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; text-align: left; }",
		"button:hover:not(:disabled) { background: var(--menu-hover, #8883); }",
		"button:disabled, span { color: var(--menu-muted, GrayText); }",
		"hr { margin: 4px 2px; border: 0; border-top: 1px solid var(--menu-border, #8886); }",
		".backdrop { position: fixed; inset: 0; }"
	].join("\n");
	const menu = document.createElement("div");
	menu.className = "menu";
	menu.setAttribute("role", "menu");
	for (const item of items) {
		if (item.separator) {
			menu.append(document.createElement("hr"));
			continue;
		}
		const button = document.createElement("button");
		button.type = "button";
		button.setAttribute("role", "menuitem");
		button.dataset.action = item.action;
		button.disabled = item.disabled === true;
		button.append(item.label);
		if (item.hint) {
			const hint = document.createElement("span");
			hint.textContent = item.hint;
			button.append(hint);
		}
		menu.append(button);
	}
	const backdrop = document.createElement("div");
	backdrop.className = "backdrop";
	root.append(style, backdrop, menu);
	const choose = (action) => {
		state.close?.();
		report(JSON.stringify({
			token,
			action
		}));
	};
	for (const type of [
		"pointerdown",
		"pointerup",
		"mousedown",
		"mouseup",
		"click",
		"auxclick",
		"dblclick",
		"wheel"
	]) root.addEventListener(type, (event) => {
		event.stopPropagation();
		if (type === "mousedown") event.preventDefault();
	});
	root.addEventListener("click", (event) => {
		if (!event.isTrusted) return;
		const item = event.target.closest("button[data-action]");
		if (item?.disabled) return;
		choose(item ? item.dataset.action : "dismiss");
	});
	root.addEventListener("contextmenu", (event) => {
		event.preventDefault();
		event.stopPropagation();
		if (event.isTrusted) choose("dismiss");
	});
	document.documentElement.append(host);
	try {
		host.popover = "manual";
		host.showPopover();
	} catch {}
	const bounds = menu.getBoundingClientRect();
	menu.style.left = `${Math.max(4, Math.min(x, innerWidth - bounds.width - 4))}px`;
	menu.style.top = `${Math.max(4, Math.min(y, innerHeight - bounds.height - 4))}px`;
	state.close = () => {
		host.remove();
		state.close = null;
	};
}
function closeContextMenu() {
	globalThis.__openchamberMenu?.close?.();
}
var call = (page, contextId, fn, argument) => page.cdp.sendSession(page.sessionId, "Runtime.callFunctionOn", {
	functionDeclaration: fn.toString(),
	executionContextId: contextId,
	arguments: argument === void 0 ? [] : [{ value: argument }],
	returnByValue: true
});
var DEFAULT_THEME = Object.freeze({
	dark: false,
	properties: {}
});
var createContextMenu = ({ navigationState, readSelection, onAction }) => {
	let observing = null;
	let open = null;
	const close = async () => {
		const current = open;
		open = null;
		if (current) await call(current.page, current.contextId, closeContextMenu).catch(() => {});
	};
	return {
		get isOpen() {
			return open !== null;
		},
		close,
		forget(sessionId) {
			if (open?.page.sessionId === sessionId) open = null;
			if (observing?.page.sessionId === sessionId) observing = null;
		},
		async observe(page) {
			await close();
			const selection = await readSelection().catch(() => "");
			observing = {
				page,
				contextId: (await page.cdp.sendSession(page.sessionId, "Page.createIsolatedWorld", {
					frameId: page.targetId,
					worldName: MENU_WORLD
				})).executionContextId,
				selection
			};
			await call(page, observing.contextId, observeContextMenu);
		},
		async settle(page, theme) {
			const current = observing;
			observing = null;
			if (!current || current.page.sessionId !== page.sessionId) return;
			const result = (await call(page, current.contextId, settleContextMenu)).result?.value;
			if (!result || result.handled) return;
			const { canGoBack, canGoForward } = navigationState();
			const token = crypto.randomUUID();
			await call(page, current.contextId, openContextMenu, {
				x: result.x,
				y: result.y,
				token,
				binding: MENU_BINDING,
				theme: theme ?? DEFAULT_THEME,
				items: [
					{
						action: "back",
						label: t("nav.back", {}, theme?.locale),
						disabled: !canGoBack
					},
					{
						action: "forward",
						label: t("nav.forward", {}, theme?.locale),
						disabled: !canGoForward
					},
					{
						action: "reload",
						label: t("nav.reload", {}, theme?.locale)
					},
					{ separator: true },
					{
						action: "copy",
						label: t("menu.copy", {}, theme?.locale)
					},
					{
						action: "paste",
						label: t("menu.paste", {}, theme?.locale),
						hint: "Ctrl/Cmd+V",
						disabled: true
					}
				]
			});
			open = {
				page,
				contextId: current.contextId,
				token,
				selection: current.selection
			};
		},
		handleBinding(sessionId, params) {
			if (!open || open.page.sessionId !== sessionId || params.executionContextId !== open.contextId) return;
			let choice;
			try {
				choice = JSON.parse(params.payload);
			} catch {
				return;
			}
			if (choice?.token !== open.token) return;
			const { selection } = open;
			open = null;
			if (typeof choice.action === "string") onAction(choice.action, selection);
		}
	};
};
// src/devtools-policy.js
var PAGE_DOMAINS = /* @__PURE__ */ new Set([
	"Accessibility",
	"Animation",
	"Audits",
	"Autofill",
	"BackgroundService",
	"BluetoothEmulation",
	"CSS",
	"CacheStorage",
	"Console",
	"DOM",
	"DOMDebugger",
	"DOMSnapshot",
	"DOMStorage",
	"Debugger",
	"DeviceOrientation",
	"Emulation",
	"EventBreakpoints",
	"FedCm",
	"Fetch",
	"FileSystem",
	"HeadlessExperimental",
	"HeapProfiler",
	"IndexedDB",
	"Input",
	"Inspector",
	"LayerTree",
	"Log",
	"Media",
	"Network",
	"Overlay",
	"Page",
	"Performance",
	"PerformanceTimeline",
	"Preload",
	"Profiler",
	"Runtime",
	"Schema",
	"Security",
	"ServiceWorker",
	"Storage",
	"WebAudio",
	"WebAuthn"
]);
var BLOCKED_PAGE_METHODS = /* @__PURE__ */ new Set([
	"Page.setDownloadBehavior",
	"DOM.setFileInputFiles",
	"Input.dispatchDragEvent",
	"Emulation.setDeviceMetricsOverride",
	"Emulation.clearDeviceMetricsOverride"
]);
var TARGET_METHODS = /* @__PURE__ */ new Set([
	"Target.setAutoAttach",
	"Target.autoAttachRelated",
	"Target.getTargetInfo",
	"Target.attachToTarget",
	"Target.detachFromTarget"
]);
var TRACING_METHODS = /* @__PURE__ */ new Set([
	"Tracing.start",
	"Tracing.end",
	"Tracing.getCategories"
]);
var CONTEXT_BOUND_METHODS = /* @__PURE__ */ new Set([
	"Storage.clearCookies",
	"Storage.getCookies",
	"Storage.setCookies"
]);
var MAX_PENDING_STREAM_REQUESTS = 1024;
var reject = () => ({ ok: false });
var deny = (message) => {
	const response = {
		id: message.id,
		error: {
			code: -32e3,
			message: "Command is not available for this page"
		}
	};
	if (message.sessionId) response.sessionId = message.sessionId;
	return {
		ok: false,
		response
	};
};
var isObject = (value) => value?.constructor === Object;
var isIdentity = (value) => value?.constructor === String && value.length > 0 && value.length <= 256;
var parseMessage = (raw) => {
	if (raw?.constructor !== String) return null;
	try {
		const value = JSON.parse(raw);
		return isObject(value) ? value : null;
	} catch {
		return null;
	}
};
var safeNavigation = (params) => {
	if (!isObject(params) || params.url?.constructor !== String) return false;
	if (params.url === "about:blank") return true;
	try {
		const url = new URL(params.url);
		return url.protocol === "http:" || url.protocol === "https:";
	} catch {
		return false;
	}
};
var createDevToolsPolicy = ({ browserContextId, targetId, sharedBrowser = false }) => {
	const sessions = /* @__PURE__ */ new Map();
	const targets = /* @__PURE__ */ new Set([targetId]);
	const ioHandles = /* @__PURE__ */ new Map();
	const pendingNetworkStreams = /* @__PURE__ */ new Map();
	let pendingNetworkStreamCount = 0;
	const rememberNetworkStream = (message) => {
		const sessionId = message.sessionId ?? null;
		const requests = pendingNetworkStreams.get(sessionId) ?? /* @__PURE__ */ new Set();
		if (requests.has(message.id)) return true;
		if (pendingNetworkStreamCount >= MAX_PENDING_STREAM_REQUESTS) return false;
		requests.add(message.id);
		pendingNetworkStreams.set(sessionId, requests);
		pendingNetworkStreamCount += 1;
		return true;
	};
	const registerNetworkStream = (message) => {
		const sessionId = message.sessionId ?? null;
		const requests = pendingNetworkStreams.get(sessionId);
		if (!requests?.delete(message.id)) return;
		pendingNetworkStreamCount -= 1;
		if (requests.size === 0) pendingNetworkStreams.delete(sessionId);
		const resource = message.result?.resource;
		if (isObject(resource) && resource.success === true && isIdentity(resource.stream)) ioHandles.set(resource.stream, sessionId);
	};
	const clearSessionResources = (sessionId) => {
		pendingNetworkStreamCount -= pendingNetworkStreams.get(sessionId)?.size ?? 0;
		pendingNetworkStreams.delete(sessionId);
		for (const [handle, ownerSessionId] of ioHandles) if (ownerSessionId === sessionId) ioHandles.delete(handle);
	};
	const contextAllowed = (params) => !isObject(params) || params.browserContextId === void 0 || params.browserContextId === browserContextId;
	const targetCommandAllowed = (message) => {
		if (!TARGET_METHODS.has(message.method)) return false;
		const params = isObject(message.params) ? message.params : {};
		if (message.method === "Target.setAutoAttach") return (params.autoAttach === true || params.autoAttach === false) && (params.autoAttach === false || params.flatten === true) && (params.waitForDebuggerOnStart === void 0 || params.waitForDebuggerOnStart === true || params.waitForDebuggerOnStart === false);
		if (message.method === "Target.autoAttachRelated") return targets.has(params.targetId) && (params.waitForDebuggerOnStart === true || params.waitForDebuggerOnStart === false);
		if (message.method === "Target.getTargetInfo") return params.targetId === void 0 || targets.has(params.targetId);
		if (message.method === "Target.attachToTarget") return isIdentity(params.targetId) && targets.has(params.targetId) && params.flatten === true;
		return isIdentity(params.sessionId) && sessions.has(params.sessionId);
	};
	const ioCommandAllowed = (message) => {
		const params = isObject(message.params) ? message.params : {};
		return (message.method === "IO.read" || message.method === "IO.close") && isIdentity(params.handle) && ioHandles.has(params.handle);
	};
	const command = (raw) => {
		const message = parseMessage(raw);
		if (!message || !Number.isSafeInteger(message.id) || message.id < 0 || message.method?.constructor !== String || message.method.length > 160 || message.params !== void 0 && !isObject(message.params)) return reject();
		if (message.sessionId !== void 0 && (!isIdentity(message.sessionId) || !sessions.has(message.sessionId))) return reject();
		if (!contextAllowed(message.params)) return reject();
		if (CONTEXT_BOUND_METHODS.has(message.method)) message.params = {
			...message.params,
			browserContextId
		};
		const domain = message.method.split(".", 1)[0];
		if (domain === "Browser") return message.method === "Browser.getVersion" ? {
			ok: true,
			message
		} : deny(message);
		if (domain === "Target") return targetCommandAllowed(message) ? {
			ok: true,
			message
		} : deny(message);
		if (domain === "Tracing") return !sharedBrowser && TRACING_METHODS.has(message.method) ? {
			ok: true,
			message
		} : deny(message);
		if (domain === "IO") {
			if (!ioCommandAllowed(message)) return reject();
			if (message.method === "IO.close") ioHandles.delete(message.params.handle);
			return {
				ok: true,
				message
			};
		}
		if (!PAGE_DOMAINS.has(domain) || BLOCKED_PAGE_METHODS.has(message.method)) return deny(message);
		if (message.method === "Page.navigate" && !safeNavigation(message.params)) return reject();
		if (message.method === "Network.loadNetworkResource" && !rememberNetworkStream(message)) return deny(message);
		return {
			ok: true,
			message
		};
	};
	const event = (raw) => {
		const message = parseMessage(raw);
		if (!message) return reject();
		if (message.sessionId !== void 0 && !sessions.has(message.sessionId)) return reject();
		if (message.method === void 0) {
			if (!Number.isSafeInteger(message.id) || message.id < 0) return reject();
			registerNetworkStream(message);
			return {
				ok: true,
				message
			};
		}
		if (message.method?.constructor !== String) return reject();
		if (message.method === "Target.attachedToTarget") {
			const params = message.params;
			const info = params?.targetInfo;
			if (!isIdentity(params?.sessionId) || !isIdentity(info?.targetId)) return reject();
			if (!(info.browserContextId === browserContextId || targets.has(info.openerId))) return reject();
			sessions.set(params.sessionId, info.targetId);
			targets.add(info.targetId);
		} else if (message.method === "Target.detachedFromTarget") {
			const detachedSessionId = message.params?.sessionId;
			const childTarget = sessions.get(detachedSessionId);
			sessions.delete(detachedSessionId);
			clearSessionResources(detachedSessionId);
			if (childTarget) targets.delete(childTarget);
		} else if (message.method === "Tracing.tracingComplete") {
			const handle = message.params?.stream;
			if (isIdentity(handle)) ioHandles.set(handle, null);
		}
		return {
			ok: true,
			message
		};
	};
	return {
		command,
		event
	};
};
// src/devtools.js
var FRONTEND_ORIGIN = "devtools://devtools";
var MAX_MESSAGE_BYTES = 67108864;
var MAX_BUFFERED_BYTES = 67108864;
var MAX_QUEUED_COMMANDS = 1024;
var COPY_BINDING = "openchamberDevtoolsCopy";
var FRONTEND_SCRIPT = `(() => {
  const setUp = () => {
    if (globalThis.openchamberDevtoolsReady) return;
    globalThis.openchamberDevtoolsReady = true;
    void Promise.all([import('./ui/legacy/legacy.js'), import('./core/host/host.js')]).then(([legacy, host]) => {
      legacy.ContextMenu.ContextMenu.useSoftMenu = true;
      const frontendHost = host.InspectorFrontendHost.InspectorFrontendHostInstance;
      const copyText = frontendHost.copyText.bind(frontendHost);
      frontendHost.copyText = (text) => {
        if (text !== null && text !== undefined) globalThis.${COPY_BINDING}(String(text));
        copyText(text);
      };
    });
  };
  if (document.readyState === 'complete') setUp();
  else addEventListener('load', setUp, { once: true });
})()`;
var pageSocketUrl = (browserEndpoint, targetId) => {
	const url = new URL(browserEndpoint);
	url.pathname = `/devtools/page/${encodeURIComponent(targetId)}`;
	return url.href;
};
var frontendViewport = (size) => ({
	width: size.width,
	height: size.height,
	mobile: false,
	deviceScaleFactor: size.deviceScaleFactor
});
var createDevTools = ({ cdp, endpoint, proxyAddress, scopeContextId, sharedBrowser = false, onCopy }) => {
	let relayStart = null;
	let relay = null;
	let contextStart = null;
	let contextId = null;
	let session = null;
	let creation = Promise.resolve();
	const stopCopies = cdp.onEvent((event) => {
		if (event.method === "Runtime.bindingCalled" && event.params.name === COPY_BINDING && session?.page && event.sessionId === session.page.sessionId) onCopy(String(event.params.payload ?? ""));
	});
	const connect = (client, request) => {
		const current = session;
		if (!current || request.url !== `/devtools/${current.token}`) {
			client.terminate();
			return;
		}
		current.link?.close();
		const policy = createDevToolsPolicy({
			browserContextId: scopeContextId,
			targetId: current.targetId,
			sharedBrowser
		});
		const upstream = new import_websocket.default(pageSocketUrl(endpoint, current.targetId), {
			maxPayload: MAX_MESSAGE_BYTES,
			perMessageDeflate: false
		});
		const queued = [];
		const link = { close() {
			client.terminate();
			upstream.terminate();
		} };
		current.link = link;
		const send = (socket, text) => {
			if (socket.readyState !== import_websocket.default.OPEN) return;
			if (socket.bufferedAmount > MAX_BUFFERED_BYTES) link.close();
			else socket.send(text);
		};
		client.on("message", (data, isBinary) => {
			const result = isBinary ? { ok: false } : policy.command(data.toString("utf8"));
			if (result.ok) {
				const text = JSON.stringify(result.message);
				if (upstream.readyState !== import_websocket.default.CONNECTING) send(upstream, text);
				else if (queued.push(text) > MAX_QUEUED_COMMANDS) link.close();
			} else if (result.response) send(client, JSON.stringify(result.response));
			else link.close();
		});
		upstream.on("open", () => {
			for (const text of queued.splice(0)) send(upstream, text);
		});
		upstream.on("message", (data, isBinary) => {
			const text = isBinary ? null : data.toString("utf8");
			if (text !== null && policy.event(text).ok) send(client, text);
			else link.close();
		});
		for (const socket of [client, upstream]) {
			socket.on("close", () => link.close());
			socket.on("error", () => link.close());
		}
	};
	const ensureRelay = () => {
		relayStart ??= new Promise((resolve, reject) => {
			const server = new import_websocket_server.default({
				host: "127.0.0.1",
				port: 0,
				maxPayload: MAX_MESSAGE_BYTES,
				perMessageDeflate: false,
				verifyClient: ({ origin, req }) => origin === FRONTEND_ORIGIN && session !== null && req.url === `/devtools/${session.token}`
			});
			server.on("connection", connect);
			server.once("error", reject);
			server.once("listening", () => {
				relay = server;
				resolve(server.address().port);
			});
		}).catch((error) => {
			relayStart = null;
			throw error;
		});
		return relayStart;
	};
	const ensureContext = (relayPort) => {
		contextStart ??= cdp.send("Target.createBrowserContext", {
			proxyServer: proxyAddress,
			proxyBypassList: `<-loopback>;127.0.0.1:${relayPort}`
		}).then((context) => {
			if (typeof context.browserContextId !== "string") throw new Error("Chrome returned no browser context id");
			contextId = context.browserContextId;
			return contextId;
		}).catch((error) => {
			contextStart = null;
			throw error;
		});
		return contextStart;
	};
	const close = async () => {
		const current = session;
		session = null;
		if (!current) return;
		current.link?.close();
		const frontendTargetId = await current.created?.then((target) => target.targetId, () => null);
		if (frontendTargetId && cdp.isOpen) await cdp.send("Target.closeTarget", { targetId: frontendTargetId }).catch(() => {});
	};
	return {
		get targetId() {
			return session?.page ? session.targetId : null;
		},
		get page() {
			return session?.page ?? null;
		},
		async open(targetId, { size, colorScheme = null }) {
			await close();
			const current = {
				targetId,
				token: crypto.randomBytes(32).toString("hex"),
				created: null,
				frontendTargetId: null,
				page: null,
				link: null
			};
			session = current;
			const stillOpening = () => {
				if (session !== current) throw new Error("DevTools closed while opening");
			};
			const port = await ensureRelay();
			stillOpening();
			const browserContextId = await ensureContext(port);
			stillOpening();
			const created = cdp.send("Target.createTarget", {
				url: `devtools://devtools/bundled/inspector.html?ws=127.0.0.1:${port}/devtools/${current.token}`,
				browserContextId,
				newWindow: true,
				background: true
			}).then((target) => {
				if (typeof target.targetId !== "string") throw new Error("Chrome returned no DevTools target id");
				current.frontendTargetId = target.targetId;
				return target;
			});
			current.created = created;
			creation = created.catch(() => {});
			await created;
			stillOpening();
			const sessionId = await cdp.attach(current.frontendTargetId);
			stillOpening();
			await cdp.sendSession(sessionId, "Runtime.addBinding", { name: COPY_BINDING });
			await cdp.sendSession(sessionId, "Page.addScriptToEvaluateOnNewDocument", { source: FRONTEND_SCRIPT });
			await cdp.sendSession(sessionId, "Runtime.evaluate", { expression: FRONTEND_SCRIPT });
			await applyViewport(cdp, sessionId, frontendViewport(size));
			if (colorScheme) await cdp.sendSession(sessionId, "Emulation.setEmulatedMedia", { features: [{
				name: "prefers-color-scheme",
				value: colorScheme
			}] });
			stillOpening();
			current.page = {
				cdp,
				sessionId,
				targetId: current.frontendTargetId,
				devtools: true
			};
			return current.page;
		},
		close,
		resize(size) {
			return session?.page ? applyViewport(cdp, session.page.sessionId, frontendViewport(size)) : Promise.resolve();
		},
		targetCreated(info) {
			if (info?.type !== "page" || !contextId || info.browserContextId !== contextId) return;
			creation.then(() => {
				if (info.targetId !== session?.frontendTargetId) return cdp.send("Target.closeTarget", { targetId: info.targetId });
			}).catch(() => {});
		},
		targetDestroyed(targetId) {
			if (!session || session.frontendTargetId !== targetId) return false;
			session.link?.close();
			session = null;
			return true;
		},
		async dispose() {
			stopCopies();
			await close();
			const frontendContext = await contextStart?.catch(() => null);
			if (frontendContext && cdp.isOpen) await cdp.send("Target.disposeBrowserContext", { browserContextId: frontendContext }).catch(() => {});
			for (const client of relay?.clients ?? []) client.terminate();
			await new Promise((resolve) => relay ? relay.close(() => resolve()) : resolve());
		}
	};
};
// src/policy-proxy.js
var ALWAYS_DENIED_V4 = new net.BlockList();
var ALWAYS_DENIED_V6 = new net.BlockList();
var PRIVATE_V4 = new net.BlockList();
var PRIVATE_V6 = new net.BlockList();
for (const [network, prefix] of [
	["0.0.0.0", 8],
	["100.64.0.0", 10],
	["169.254.0.0", 16],
	["192.0.0.0", 24],
	["192.0.2.0", 24],
	["192.88.99.0", 24],
	["198.18.0.0", 15],
	["198.51.100.0", 24],
	["203.0.113.0", 24],
	["224.0.0.0", 4],
	["240.0.0.0", 4]
]) ALWAYS_DENIED_V4.addSubnet(network, prefix, "ipv4");
for (const [network, prefix] of [
	["::", 128],
	["64:ff9b::", 96],
	["100::", 64],
	["2001::", 32],
	["2001:db8::", 32],
	["2002::", 16],
	["fc00::", 7],
	["fe80::", 10],
	["ff00::", 8],
	["::ffff:0:0", 96]
]) ALWAYS_DENIED_V6.addSubnet(network, prefix, "ipv6");
for (const [network, prefix] of [
	["10.0.0.0", 8],
	["127.0.0.0", 8],
	["172.16.0.0", 12],
	["192.168.0.0", 16]
]) PRIVATE_V4.addSubnet(network, prefix, "ipv4");
PRIVATE_V6.addAddress("::1", "ipv6");
var LOOPBACK_BLOCK = new net.BlockList();
LOOPBACK_BLOCK.addSubnet("127.0.0.0", 8, "ipv4");
LOOPBACK_BLOCK.addAddress("::1", "ipv6");
var normalizeHost = (host) => String(host || "").replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
var familyOf = (address) => net.isIP(address) === 6 ? "ipv6" : "ipv4";
var isPrivateAddress = (address) => familyOf(address) === "ipv6" ? PRIVATE_V6.check(address, "ipv6") : PRIVATE_V4.check(address, "ipv4");
var permanentlyDenied = (address) => {
	const family = familyOf(address);
	if (!net.isIP(address)) return "DNS returned an invalid address";
	if (!(family === "ipv6" ? ALWAYS_DENIED_V6.check(address, family) : ALWAYS_DENIED_V4.check(address, family))) return null;
	if (family === "ipv6" && address.toLowerCase().startsWith("::ffff:")) return "IPv4-mapped addresses are denied";
	if (family === "ipv4" && address.startsWith("169.254.")) return "IPv4 link-local addresses are denied";
	return "Unspecified, link-local, transition, multicast, CGNAT, or reserved addresses are denied";
};
var grantProtocol = (protocol) => protocol === "ws:" ? "http:" : protocol === "wss:" ? "https:" : protocol;
var LOOPBACK_ADDRESSES = ["127.0.0.1", "::1"];
var hasGrant = (grants, hostname, address, port, protocol) => grants.some((grant) => {
	if (grant.block) return grant.ports.some(([first, last]) => port >= first && port <= last) && grant.block.check(address, familyOf(address));
	if (grant.domain) return grant.ports.some(([first, last]) => port >= first && port <= last) && (hostname === grant.domain || hostname.endsWith(`.${grant.domain}`)) && !LOOPBACK_BLOCK.check(address, familyOf(address));
	const host = normalizeHost(grant.host);
	return grant.port === port && (!grant.protocol || grant.protocol === grantProtocol(protocol)) && (host === hostname || hostname === "localhost" && host === address && LOOPBACK_ADDRESSES.includes(address));
});
var classifyProxyTarget = async (target, { grants = [], devServerGrants = null, lookup = dns.promises.lookup } = {}) => {
	let url;
	try {
		url = target instanceof URL ? new URL(target) : new URL(String(target));
	} catch {
		return {
			allowed: false,
			reason: "Invalid proxy target"
		};
	}
	if (![
		"http:",
		"https:",
		"ws:",
		"wss:"
	].includes(url.protocol)) return {
		allowed: false,
		reason: "Unsupported proxy target protocol"
	};
	const hostname = normalizeHost(url.hostname);
	const port = Number(url.port || (url.protocol === "https:" || url.protocol === "wss:" ? 443 : 80));
	if (!hostname || !Number.isInteger(port) || port < 1 || port > 65535) return {
		allowed: false,
		reason: "Invalid proxy target authority"
	};
	if (hostname === "metadata.google.internal") return {
		allowed: false,
		reason: "Cloud metadata host is denied"
	};
	let resolvedGrants = null;
	const grantsFor = async () => {
		resolvedGrants ??= devServerGrants ? [...grants, ...await devServerGrants()] : grants;
		return resolvedGrants;
	};
	let answers;
	if (hostname === "localhost") {
		const granted = await grantsFor();
		const address = LOOPBACK_ADDRESSES.find((candidate) => hasGrant(granted, hostname, candidate, port, url.protocol));
		if (address) answers = [{
			address,
			family: net.isIP(address)
		}];
	}
	if (!answers && net.isIP(hostname)) answers = [{
		address: hostname,
		family: net.isIP(hostname)
	}];
	else if (!answers) try {
		answers = await lookup(hostname, {
			all: true,
			verbatim: true
		});
	} catch {
		return {
			allowed: false,
			reason: "DNS resolution failed"
		};
	}
	if (!Array.isArray(answers) || answers.length === 0) return {
		allowed: false,
		reason: "DNS returned no addresses"
	};
	for (const answer of answers) {
		const address = normalizeHost(answer?.address);
		const reason = permanentlyDenied(address);
		if (reason) return {
			allowed: false,
			reason
		};
		if (isPrivateAddress(address) && !hasGrant(await grantsFor(), hostname, address, port, url.protocol)) return {
			allowed: false,
			reason: "Private or loopback address requires an allowed origin",
			grantable: true
		};
	}
	const pinned = answers[0];
	return {
		allowed: true,
		address: normalizeHost(pinned.address),
		family: Number(pinned.family) || net.isIP(pinned.address),
		port,
		url
	};
};
var escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
var originOf = (target) => {
	try {
		const { origin } = new URL(target);
		return origin === "null" ? null : origin;
	} catch {
		return null;
	}
};
var isLoopbackOrigin = (origin) => {
	try {
		return /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])$/.test(new URL(origin).hostname);
	} catch {
		return false;
	}
};
/**
* @param {string} reason
* @param {{ origin?: string | null, grantable?: boolean, configPath?: string | null, discoverDevServers?: boolean }} options
*/
var deniedPage = (reason, { origin = null, grantable = false, configPath = null, discoverDevServers = false }) => {
	const shownOrigin = origin ? `<code>${escapeHtml(origin)}</code>` : "";
	const configFile = configPath ? `<code>${escapeHtml(configPath)}</code>` : "the extension's <code>config.json</code>";
	const discovery = !isLoopbackOrigin(origin) ? "" : discoverDevServers ? "<p>Development-server discovery is on, but no eligible server is listening on this port. Servers run by OpenChamber itself, OpenCode, or this extension are never granted.</p>" : "<p>To reach local development servers without listing each one, set <code>\"discoverDevServers\": true</code> instead.</p>";
	const [title, content] = grantable && origin ? [`Blocked: ${origin}`, `<h1>This private address is blocked</h1>
<p>${shownOrigin} points to the machine running OpenChamber or its local network. Server Browser blocks private and loopback addresses until you allow them, so pages and agents cannot reach those services without permission.</p>
<p>To allow it, add the origin to <code>allowedOrigins</code> in ${configFile} and restart the extension:</p>
<pre>${escapeHtml(`{\n  "allowedOrigins": [${JSON.stringify(origin)}]\n}`)}</pre>
<p>For several machines or ports, add a private CIDR block and its ports to <code>allowedNetworks</code>, or an internal domain and its ports to <code>allowedDomains</code>, instead.</p>
${discovery}
<p class="note"><code>localhost</code> and private addresses resolve on the machine running OpenChamber, not on your device.</p>`] : [`Can't open ${origin ?? "this address"}`, `<h1>This address can't be opened</h1>
<p>${shownOrigin ? `${shownOrigin}: ` : ""}${escapeHtml(reason)}.</p>`];
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
:root { color-scheme: light dark; font: 15px/1.55 system-ui, sans-serif; }
body { display: grid; min-height: 100vh; margin: 0; place-items: center; background: Canvas; color: CanvasText; }
main { box-sizing: border-box; width: 100%; max-width: 560px; padding: 32px 24px; }
small { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; opacity: .55; }
h1 { margin: 6px 0 12px; font-size: 20px; line-height: 1.3; }
p, pre { margin: 0 0 12px; }
code, pre { font: 13px/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
code { overflow-wrap: anywhere; }
pre { padding: 12px 14px; white-space: pre-wrap; overflow-wrap: anywhere; border-radius: 8px; background: rgba(127, 127, 127, .12); }
.note { font-size: 13px; opacity: .7; }
</style>
</head>
<body><main><small>Server Browser</small>
${content}
</main></body>
</html>
`;
};
var denyHttp = (response, reason, page = {}) => {
	response.writeHead(403, {
		"content-type": "text/html; charset=utf-8",
		"content-security-policy": "default-src 'none'; style-src 'unsafe-inline'",
		"cache-control": "no-store",
		connection: "close"
	});
	response.end(deniedPage(reason, page));
};
var denySocket = (socket, reason, status = "403 Forbidden") => {
	if (socket.destroyed || socket.writableEnded) return;
	socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Type: text/plain\r\n\r\nForbidden: ${reason}\n`);
};
var track = (collection, socket) => {
	collection.add(socket);
	socket.once("close", () => collection.delete(socket));
	return socket;
};
var createPolicyProxy = (policy = {}) => {
	const downstreamSockets = /* @__PURE__ */ new Set();
	const upstreamSockets = /* @__PURE__ */ new Set();
	let listening = false;
	let closed = false;
	let closePromise = null;
	const server = http.createServer((request, response) => {
		(async () => {
			let upstream = null;
			let downstreamClosed = request.aborted || response.destroyed;
			const closeDownstream = () => {
				downstreamClosed = true;
				upstream?.destroy();
			};
			request.once("aborted", closeDownstream);
			response.once("close", closeDownstream);
			const decision = await classifyProxyTarget(request.url, policy);
			await new Promise((resolve) => setImmediate(resolve));
			if (downstreamClosed || response.writableEnded) return;
			if (closed) return denyHttp(response, "Browser proxy is closed");
			if (!decision.allowed) return denyHttp(response, decision.reason, {
				origin: originOf(request.url),
				grantable: decision.grantable,
				configPath: policy.configPath,
				discoverDevServers: Boolean(policy.devServerGrants)
			});
			if (decision.url.protocol !== "http:") return denyHttp(response, "Plain proxy requests must use HTTP");
			const headers = {
				...request.headers,
				host: decision.url.host
			};
			delete headers["proxy-connection"];
			upstream = http.request({
				hostname: decision.address,
				family: decision.family,
				port: decision.port,
				method: request.method,
				path: `${decision.url.pathname}${decision.url.search}`,
				headers,
				agent: false
			}, (upstreamResponse) => {
				response.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers);
				upstreamResponse.pipe(response);
			});
			upstream.on("socket", (socket) => track(upstreamSockets, socket));
			upstream.on("error", () => {
				if (!response.headersSent) response.writeHead(502, { connection: "close" });
				response.end();
			});
			request.pipe(upstream);
		})().catch(() => denyHttp(response, "Proxy classification failed"));
	});
	server.on("connection", (socket) => {
		track(downstreamSockets, socket);
		socket.on("error", () => socket.destroy());
	});
	server.on("connect", (request, client, head) => {
		(async () => {
			let upstream = null;
			let downstreamClosed = client.destroyed;
			client.once("close", () => {
				downstreamClosed = true;
				upstream?.destroy();
			});
			const decision = await classifyProxyTarget(`https://${request.url}`, policy);
			await new Promise((resolve) => setImmediate(resolve));
			if (downstreamClosed) return;
			if (closed) return client.destroy();
			if (!decision.allowed) return denySocket(client, decision.reason);
			upstream = track(upstreamSockets, net.connect({
				host: decision.address,
				family: decision.family,
				port: decision.port
			}));
			upstream.once("close", () => client.destroy());
			upstream.once("connect", () => {
				client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
				if (head.length > 0) upstream.write(head);
				client.pipe(upstream).pipe(client);
			});
			upstream.once("error", () => denySocket(client, "Upstream connection failed", "502 Bad Gateway"));
		})().catch(() => denySocket(client, "Proxy classification failed"));
	});
	server.on("upgrade", (request, client, head) => {
		(async () => {
			let upstream = null;
			let downstreamClosed = client.destroyed;
			client.once("close", () => {
				downstreamClosed = true;
				upstream?.destroy();
			});
			const decision = await classifyProxyTarget(request.url, policy);
			await new Promise((resolve) => setImmediate(resolve));
			if (downstreamClosed) return;
			if (closed) return client.destroy();
			if (!decision.allowed) return denySocket(client, decision.reason);
			if (decision.url.protocol !== "ws:") return denySocket(client, "Plain upgrades must use WebSocket");
			upstream = track(upstreamSockets, net.connect({
				host: decision.address,
				family: decision.family,
				port: decision.port
			}));
			upstream.once("close", () => client.destroy());
			upstream.once("connect", () => {
				const lines = [`${request.method} ${decision.url.pathname}${decision.url.search} HTTP/${request.httpVersion}`];
				for (let index = 0; index < request.rawHeaders.length; index += 2) {
					const name = request.rawHeaders[index];
					const value = name.toLowerCase() === "host" ? decision.url.host : request.rawHeaders[index + 1];
					lines.push(`${name}: ${value}`);
				}
				upstream.write(`${lines.join("\r\n")}\r\n\r\n`);
				if (head.length > 0) upstream.write(head);
				client.pipe(upstream).pipe(client);
			});
			upstream.once("error", () => denySocket(client, "Upstream connection failed", "502 Bad Gateway"));
		})().catch(() => denySocket(client, "Proxy classification failed"));
	});
	return {
		get address() {
			const value = server.address();
			return value && typeof value === "object" ? `127.0.0.1:${value.port}` : null;
		},
		async listen() {
			if (listening) return this.address;
			if (closed) throw new Error("Browser proxy is closed");
			await new Promise((resolve, reject) => {
				server.once("error", reject);
				server.listen(0, "127.0.0.1", resolve);
			});
			listening = true;
			return this.address;
		},
		close() {
			if (closePromise) return closePromise;
			closed = true;
			closePromise = new Promise((resolve) => {
				if (listening) server.close(resolve);
				else resolve();
				for (const socket of downstreamSockets) socket.destroy();
				for (const socket of upstreamSockets) socket.destroy();
				listening = false;
			});
			return closePromise;
		}
	};
};
// src/config.js
var HTTP_PROTOCOLS = /* @__PURE__ */ new Set(["http:", "https:"]);
var parseAllowedOrigin = (value, index) => {
	if (typeof value !== "string" || value.trim() !== value || value.length === 0) throw new Error(`config.allowedOrigins[${index}] must be a non-empty origin`);
	let url;
	try {
		url = new URL(value);
	} catch {
		throw new Error(`config.allowedOrigins[${index}] is not a valid URL origin`);
	}
	if (!HTTP_PROTOCOLS.has(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error(`config.allowedOrigins[${index}] must be an http(s) origin without credentials, path, query, or hash`);
	return url.origin;
};
var parsePorts = (value, label) => {
	if (!Array.isArray(value) || value.length === 0) throw new Error(`${label}.ports must be a non-empty array`);
	return Object.freeze(value.map((entry, index) => {
		const range = typeof entry === "string" ? /^(\d+)(?:-(\d+))?$/.exec(entry) : null;
		const [first, last] = range ? [Number(range[1]), Number(range[2] ?? range[1])] : [entry, entry];
		if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last > 65535 || first > last) throw new Error(`${label}.ports[${index}] must be a port or a "first-last" range`);
		return Object.freeze([first, last]);
	}));
};
var parseAllowedNetwork = (value, index) => {
	const label = `config.allowedNetworks[${index}]`;
	if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object with cidr and ports`);
	const cidr = typeof value.cidr === "string" ? /^([\d.]+)\/(\d+)$/.exec(value.cidr) : null;
	const prefix = Number(cidr?.[2]);
	if (!cidr || !net.isIPv4(cidr[1]) || prefix < 8 || prefix > 32 || !isPrivateAddress(cidr[1])) throw new Error(`${label}.cidr must be a private or loopback IPv4 block from /8 to /32, such as 192.168.1.0/24`);
	return Object.freeze({
		cidr: value.cidr,
		address: cidr[1],
		prefix,
		ports: parsePorts(value.ports, label)
	});
};
var DOMAIN_PATTERN = /^(?=.{1,253}$)(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/;
var parseAllowedDomain = (value, index) => {
	const label = `config.allowedDomains[${index}]`;
	if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object with domain and ports`);
	const domain = typeof value.domain === "string" ? domainToASCII(value.domain.trim()).replace(/\.$/, "") : "";
	if (!DOMAIN_PATTERN.test(domain) || net.isIP(domain)) throw new Error(`${label}.domain must be a DNS name with at least two labels, such as intranet.example`);
	return Object.freeze({
		domain,
		ports: parsePorts(value.ports, label)
	});
};
var MAX_IDLE_MINUTES = 1440;
var MAX_SCOPES = 16;
var parseBound = (value, label, max) => {
	if (value === void 0) return null;
	if (!Number.isInteger(value) || value < 1 || value > max) throw new Error(`${label} must be a whole number from 1 to ${max}`);
	return value;
};
var extensionRootFrom = (entryUrl) => path.resolve(path.dirname(fileURLToPath(entryUrl)), "..");
var parseConfig = (value) => {
	if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error("config.json must contain an object");
	const chromePath = value.chromePath;
	if (chromePath !== void 0 && (typeof chromePath !== "string" || chromePath.trim().length === 0)) throw new Error("config.chromePath must be a non-empty string when provided");
	if (value.allowedOrigins !== void 0 && !Array.isArray(value.allowedOrigins)) throw new Error("config.allowedOrigins must be an array");
	if (value.allowedNetworks !== void 0 && !Array.isArray(value.allowedNetworks)) throw new Error("config.allowedNetworks must be an array");
	if (value.allowedDomains !== void 0 && !Array.isArray(value.allowedDomains)) throw new Error("config.allowedDomains must be an array");
	if (value.discoverDevServers !== void 0 && typeof value.discoverDevServers !== "boolean") throw new Error("config.discoverDevServers must be true or false");
	if (value.noSandbox !== void 0 && typeof value.noSandbox !== "boolean") throw new Error("config.noSandbox must be true or false");
	if (value.projectProfiles !== void 0 && typeof value.projectProfiles !== "boolean") throw new Error("config.projectProfiles must be true or false");
	if (value.extensions !== void 0 && !Array.isArray(value.extensions)) throw new Error("config.extensions must be an array of extension folder paths");
	const idleMinutes = parseBound(value.idleMinutes, "config.idleMinutes", MAX_IDLE_MINUTES);
	const maxScopes = parseBound(value.maxScopes, "config.maxScopes", MAX_SCOPES);
	const allowedOrigins = (value.allowedOrigins ?? []).map(parseAllowedOrigin);
	if (value.basicAuth !== void 0 && !Array.isArray(value.basicAuth)) throw new Error("config.basicAuth must be an array");
	if (value.basicAuthHandover !== void 0 && typeof value.basicAuthHandover !== "boolean") throw new Error("config.basicAuthHandover must be true or false");
	return Object.freeze({
		basicAuth: Object.freeze((value.basicAuth ?? []).map(parseBasicAuthEntry)),
		basicAuthHandover: value.basicAuthHandover === true,
		chromePath: chromePath?.trim() ?? null,
		allowedOrigins: Object.freeze([...new Set(allowedOrigins)]),
		allowedNetworks: Object.freeze((value.allowedNetworks ?? []).map(parseAllowedNetwork)),
		allowedDomains: Object.freeze((value.allowedDomains ?? []).map(parseAllowedDomain)),
		discoverDevServers: value.discoverDevServers === true,
		noSandbox: value.noSandbox === true,
		...value.projectProfiles === true ? { projectProfiles: true } : {},
		extensions: Object.freeze((value.extensions ?? []).map((entry) => typeof entry === "string" ? entry.trim() : entry)),
		idleMinutes,
		maxScopes
	});
};
var loadConfig = ({ entryUrl = import.meta.url, configPath } = {}) => {
	const resolvedPath = configPath ?? path.join(extensionRootFrom(entryUrl), "config.json");
	let value = {};
	try {
		value = JSON.parse(fs.readFileSync(resolvedPath, "utf8"));
	} catch (error) {
		if (error instanceof SyntaxError) throw new Error(`Invalid JSON in ${resolvedPath}: ${error.message}`, { cause: error });
		if (error?.code !== "ENOENT") throw error;
	}
	return Object.freeze({
		...parseConfig(value),
		configPath: resolvedPath
	});
};
var originGrants = (allowedOrigins) => allowedOrigins.map((origin) => {
	const url = new URL(origin);
	return {
		host: url.hostname,
		port: Number(url.port || (url.protocol === "https:" ? 443 : 80)),
		protocol: url.protocol
	};
});
var domainGrants = (allowedDomains) => allowedDomains.map(({ domain, ports }) => ({
	domain,
	ports
}));
var networkGrants = (allowedNetworks) => allowedNetworks.map(({ address, prefix, ports }) => {
	const block = new net.BlockList();
	block.addSubnet(address, prefix, "ipv4");
	return {
		block,
		ports
	};
});
// src/native-select-compatibility.js
var STYLE_TEXT = `
select:not([multiple]):not([size]),
select:not([multiple])[size="1"],
select:not([multiple]):not([size])::picker(select),
select:not([multiple])[size="1"]::picker(select) {
  appearance: base-select !important;
}
`;
var frameIds = (node) => [node.frame.id, ...(node.childFrames ?? []).flatMap(frameIds)];
var messageFor = (error) => {
	return `Native select compatibility is unavailable on this page.${error instanceof Error && error.message.trim() ? ` ${error.message}` : ""}`;
};
var createNativeSelectCompatibility = ({ ensurePage, reportError }) => {
	const styleSheets = /* @__PURE__ */ new Map();
	let enabled = false;
	let error = "";
	let queue = Promise.resolve();
	const enqueue = (operation) => {
		const pending = queue.catch(() => {}).then(operation);
		queue = pending;
		return pending;
	};
	const clearOwnedStyles = async (page) => {
		let failure = null;
		for (const [frameId, styleSheetId] of styleSheets) try {
			await page.cdp.sendSession(page.sessionId, "CSS.setStyleSheetText", {
				styleSheetId,
				text: ""
			});
			styleSheets.delete(frameId);
		} catch (cause) {
			if (/style.?sheet.*not found/i.test(String(cause))) styleSheets.delete(frameId);
			else failure ??= cause;
		}
		if (failure) throw failure;
	};
	const addFrameStyle = async (page, frameId) => {
		if (styleSheets.has(frameId)) return;
		const styleSheetId = (await page.cdp.sendSession(page.sessionId, "CSS.createStyleSheet", { frameId })).styleSheetId;
		styleSheets.set(frameId, styleSheetId);
		await page.cdp.sendSession(page.sessionId, "CSS.setStyleSheetText", {
			styleSheetId,
			text: STYLE_TEXT
		});
	};
	const fail = async (page, cause) => {
		enabled = false;
		error = messageFor(cause);
		await clearOwnedStyles(page).catch(() => {});
		reportError(error);
		throw new Error(error, { cause });
	};
	const installCurrentFrames = async (page) => {
		if ((await page.cdp.sendSession(page.sessionId, "Runtime.evaluate", {
			expression: `CSS.supports('appearance', 'base-select')`,
			returnByValue: true
		})).result?.value !== true) throw new Error("This Chrome version does not support appearance: base-select");
		await page.cdp.sendSession(page.sessionId, "DOM.enable");
		await page.cdp.sendSession(page.sessionId, "CSS.enable");
		const tree = await page.cdp.sendSession(page.sessionId, "Page.getFrameTree");
		if (!tree.frameTree?.frame?.id) throw new Error("Chrome returned no document frame");
		for (const frameId of frameIds(tree.frameTree)) await addFrameStyle(page, frameId);
	};
	return {
		get enabled() {
			return enabled;
		},
		get error() {
			return error;
		},
		setEnabled(nextEnabled) {
			return enqueue(async () => {
				const page = await ensurePage();
				if (!nextEnabled) {
					try {
						await clearOwnedStyles(page);
						enabled = false;
						error = "";
					} catch (cause) {
						await fail(page, cause);
					}
					return;
				}
				enabled = true;
				try {
					await installCurrentFrames(page);
					error = "";
				} catch (cause) {
					await fail(page, cause);
				}
			});
		},
		frameNavigated(frameId) {
			styleSheets.delete(frameId);
			if (!enabled) return;
			enqueue(async () => {
				if (!enabled) return;
				const page = await ensurePage();
				try {
					await addFrameStyle(page, frameId);
					error = "";
				} catch (cause) {
					await fail(page, cause);
				}
			}).catch(() => {});
		},
		frameDetached(frameId) {
			styleSheets.delete(frameId);
		},
		whenIdle() {
			return queue;
		}
	};
};
// src/surface.js
var BUTTON_NAMES = [
	"left",
	"middle",
	"right"
];
var MULTI_CLICK_MS = 500;
var MULTI_CLICK_DISTANCE = 4;
var KEY_CODES = Object.freeze({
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
	Delete: 46
});
var CODE_KEY_CODES = Object.freeze({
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
	IntlBackslash: 226
});
var virtualKeyCode = (key, code) => KEY_CODES[key] ?? (/^[a-z\d]$/i.test(key) ? key.toUpperCase().charCodeAt(0) : /^(Key[A-Z]|Digit\d)$/.test(code) ? code.charCodeAt(code.length - 1) : CODE_KEY_CODES[code] ?? 0);
var modifiersMask = (modifiers) => (modifiers.alt ? 1 : 0) | (modifiers.ctrl ? 2 : 0) | (modifiers.meta ? 4 : 0) | (modifiers.shift ? 8 : 0);
var mouseButton = (button) => BUTTON_NAMES[button] ?? "none";
var heldButton = (buttons) => buttons & 1 ? "left" : buttons & 2 ? "right" : buttons & 4 ? "middle" : "none";
var baseCharacter = (key, code) => code === `Key${key.toUpperCase()}` || code === `Digit${key}`;
var untilDialog = (runtime, dispatched) => new Promise((resolve, reject) => {
	const stop = runtime.onDialog(() => {
		stop();
		dispatched.catch(() => {});
		resolve();
	});
	dispatched.then(resolve, reject).finally(stop);
});
var dispatchInput = async (page, event, scale, clickCount) => {
	if (event.type === "text") {
		await page.cdp.sendSession(page.sessionId, "Input.insertText", { text: event.text });
		return;
	}
	if (event.type === "pointer") {
		await page.cdp.sendSession(page.sessionId, "Input.dispatchMouseEvent", {
			type: {
				down: "mousePressed",
				up: "mouseReleased",
				move: "mouseMoved"
			}[event.action],
			x: event.x / scale,
			y: event.y / scale,
			button: event.action === "move" ? heldButton(event.buttons) : mouseButton(event.button),
			buttons: event.buttons,
			clickCount,
			modifiers: modifiersMask(event.modifiers)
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
			modifiers: modifiersMask(event.modifiers)
		});
		return;
	}
	const { alt, ctrl, meta, shift } = event.modifiers;
	const keyCode = event.keyCode || virtualKeyCode(event.key, event.code);
	const single = [...event.key].length === 1;
	const composed = single && alt && !baseCharacter(event.key, event.code);
	const modifiers = composed && ctrl ? {
		alt: false,
		ctrl: false,
		meta,
		shift
	} : event.modifiers;
	const down = event.action === "down";
	const text = down && single && !meta && (composed || !alt && !ctrl) ? event.key : down && event.key === "Enter" && !alt && !ctrl && !meta ? "\r" : null;
	const selectAll = down && event.key.toLowerCase() === "a" && (ctrl || meta) && !alt && !shift;
	await page.cdp.sendSession(page.sessionId, "Input.dispatchKeyEvent", {
		type: down ? "keyDown" : "keyUp",
		key: event.key,
		code: event.code,
		modifiers: modifiersMask(modifiers),
		windowsVirtualKeyCode: keyCode,
		nativeVirtualKeyCode: keyCode,
		...text ? {
			text,
			unmodifiedText: text
		} : {},
		...selectAll ? { commands: ["selectAll"] } : {}
	});
};
var clipboardExpression = `(() => {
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
var stopScreencast = (page) => {
	if (page?.cdp.isOpen) page.cdp.sendSession(page.sessionId, "Page.stopScreencast").catch(() => {});
};
var createSurface = (runtime) => {
	const waiters = /* @__PURE__ */ new Set();
	let page = null;
	let unsubscribe = null;
	let latest = null;
	let sequence = 0;
	let closed = false;
	let startPromise = null;
	let target = 0;
	let swallowEscapeUp = false;
	let lastPress = null;
	const clickCount = (event) => {
		if (event.type !== "pointer" || event.action === "move") return 0;
		if (event.action === "up") return lastPress?.count ?? 1;
		const now = Date.now();
		const continues = lastPress?.button === event.button && now - lastPress.at <= MULTI_CLICK_MS && Math.abs(event.x - lastPress.x) <= MULTI_CLICK_DISTANCE && Math.abs(event.y - lastPress.y) <= MULTI_CLICK_DISTANCE;
		lastPress = {
			at: now,
			x: event.x,
			y: event.y,
			button: event.button,
			count: continues ? lastPress.count + 1 : 1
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
		for (const waiter of waiters) if (frame.sequence > waiter.after) finishWaiter(waiter, frame);
	};
	const detach = () => {
		unsubscribe?.();
		unsubscribe = null;
		stopScreencast(page);
		page = null;
	};
	const startSurface = async () => {
		const retryUntil = Date.now() + 2e3;
		for (;;) {
			const expected = target;
			const current = await runtime.surfacePage();
			if (closed) throw new Error("Surface is closed");
			if (page?.sessionId === current.sessionId && unsubscribe) return current;
			detach();
			page = current;
			unsubscribe = current.cdp.onEvent((event) => {
				if (event.sessionId !== current.sessionId || event.method !== "Page.screencastFrame") return;
				current.cdp.sendSession(current.sessionId, "Page.screencastFrameAck", { sessionId: event.params.sessionId }).catch(() => {});
				const bytes = Buffer.from(String(event.params.data ?? ""), "base64");
				if (bytes.length === 0 || bytes.length > 8e6) return;
				sequence += 1;
				publish({
					sequence,
					bytes,
					mime: "image/jpeg",
					width: Math.round((event.params.metadata?.deviceWidth ?? runtime.viewport?.width ?? 0) * runtime.scale),
					height: Math.round((event.params.metadata?.deviceHeight ?? runtime.viewport?.height ?? 0) * runtime.scale),
					title: runtime.title
				});
			});
			try {
				await current.cdp.sendSession(current.sessionId, "Page.startScreencast", {
					format: "jpeg",
					quality: current.devtools ? 90 : 72,
					everyNthFrame: 1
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
			detach();
		}
	};
	const start = () => {
		if (closed) return Promise.reject(/* @__PURE__ */ new Error("Surface is closed"));
		if (!startPromise) startPromise = startSurface().catch((error) => {
			unsubscribe?.();
			unsubscribe = null;
			page = null;
			throw error;
		}).finally(() => {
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
				const waiter = {
					after,
					signal,
					resolve,
					reject,
					timer: null,
					onAbort: null
				};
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
			const menu = current.devtools ? null : runtime.contextMenu;
			for (const event of events) {
				if (event.type === "key" && event.key === "Escape" && event.action === "up" && swallowEscapeUp) {
					swallowEscapeUp = false;
					continue;
				}
				const secondary = menu !== null && event.type === "pointer" && event.button === 2;
				if (menu?.isOpen) {
					const dismissOnly = event.type === "wheel" || event.type === "key" && event.key === "Escape";
					if (dismissOnly || event.type === "key" || secondary && event.action === "down") await menu.close();
					if (dismissOnly) {
						swallowEscapeUp = event.type === "key";
						continue;
					}
				}
				if (runtime.dialog) return;
				if (secondary && event.action === "down") await menu.observe(current).catch(() => {});
				await untilDialog(runtime, dispatchInput(current, event, runtime.scale, clickCount(event)));
				if (secondary && event.action === "up") await menu.settle(current, theme).catch(() => {});
			}
		},
		control(controller) {
			if (runtime.controller !== controller) runtime.contextMenu.close();
			runtime.controller = controller;
		},
		resize(size) {
			return runtime.setPanelSize(size);
		},
		async clipboard() {
			const current = await start();
			const response = await current.cdp.sendSession(current.sessionId, "Runtime.evaluate", {
				expression: clipboardExpression,
				returnByValue: true
			});
			return typeof response.result?.value === "string" ? response.result.value : "";
		},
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
		}
	};
};
// src/browser-runtime.js
var boundedText = (value, maximum = 1e3) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, maximum);
var createTab = (targetId, sessionId, openerId) => ({
	targetId,
	sessionId,
	openerId,
	mainFrameId: targetId,
	url: "about:blank",
	title: "",
	isLoading: false,
	canGoBack: false,
	canGoForward: false,
	navigationRefresh: null,
	navigationStale: false,
	navigationTimer: null,
	problems: [],
	authNotice: null,
	authAnswered: /* @__PURE__ */ new Set(),
	compatibility: null,
	lastActive: 0,
	dialog: null
});
var problemsOf = (current, viewerLocale = null) => {
	if (!current) return [];
	const notice = current.authNotice;
	const message = !notice ? null : viewerLocale ? t(notice.rejected ? "console.signInRefused" : "console.signIn", { origin: notice.origin }, viewerLocale) : notice.message;
	return [...notice ? [{
		level: "error",
		message,
		source: "http-auth"
	}] : [], ...current.problems];
};
var isScopePage = (info, contextId) => info?.type === "page" && info.browserContextId === contextId && info.subtype !== "prerender";
var addProblem = (current, problem) => {
	if (!problem.message) return;
	current.problems.push(problem);
	if (current.problems.length > 50) current.problems.shift();
};
var profileContext = async (cdp) => {
	const created = new Set((await cdp.send("Target.getBrowserContexts")).browserContextIds);
	const { targetInfos } = await cdp.send("Target.getTargets");
	const id = targetInfos.find((info) => info.browserContextId && !created.has(info.browserContextId))?.browserContextId;
	if (!id) throw new Error("Chrome reported no page in its profile's own browser context");
	return id;
};
var createBrowserRuntime = ({ chromePath = null, extensions = [], noSandbox = false, allowedOrigins = [], allowedNetworks = [], allowedDomains = [], configPath = null, devServers = null, profile = null, basicAuth = null, authCommand = null } = {}) => {
	const chrome = profile ? null : createChromeProcess({
		chromePath,
		extensions,
		noSandbox
	});
	const proxy = profile ? null : createPolicyProxy({
		grants: [
			...originGrants(allowedOrigins),
			...networkGrants(allowedNetworks),
			...domainGrants(allowedDomains)
		],
		configPath,
		devServerGrants: devServers ? () => devServers.grants() : null
	});
	const shutdownController = new AbortController();
	const tabs = /* @__PURE__ */ new Map();
	const sessions = /* @__PURE__ */ new Map();
	const attaching = /* @__PURE__ */ new Map();
	const backgroundTargets = /* @__PURE__ */ new Set();
	const agentTargets = /* @__PURE__ */ new Set();
	let lastUsedTargetId = null;
	let targetCreation = Promise.resolve();
	const tabListeners = /* @__PURE__ */ new Set();
	let activeTargetId = null;
	let activations = 0;
	let nativeSelectEnabled = false;
	let cdp = null;
	let contextId = null;
	let tabUserAgent = null;
	let devtools = null;
	let eventCleanup = null;
	let startupPromise = null;
	let pagePromise = null;
	let actionQueue = Promise.resolve();
	let closed = false;
	let dead = null;
	const deathListeners = /* @__PURE__ */ new Set();
	let viewportConfig = {
		mode: "auto",
		source: "viewer",
		mobile: false,
		fixed: null,
		panel: null
	};
	let requestedScale = 1;
	let scale = 1;
	let primaryScreen = null;
	const effectiveViewport = () => {
		const size = viewportConfig.mode === "fixed" ? viewportConfig.fixed : viewportConfig.panel ? fitPanel(viewportConfig.panel) : presetViewport("desktop");
		return {
			width: size.width,
			height: size.height,
			mobile: viewportConfig.mobile,
			deviceScaleFactor: scale
		};
	};
	const devtoolsSize = () => ({
		...viewportConfig.panel ?? presetViewport("desktop"),
		deviceScaleFactor: scale
	});
	const markDead = () => {
		if (closed || dead) return;
		dead = new PhraseError("error.chromeStopped");
		shutdownController.abort(dead);
		for (const listener of deathListeners) listener(dead);
	};
	const stopWatchingChrome = (profile ?? chrome).onExit(markDead);
	const activeTab = () => tabs.get(activeTargetId) ?? null;
	const runtime = {
		get viewport() {
			return effectiveViewport();
		},
		get viewportState() {
			const { width, height, mobile } = effectiveViewport();
			return {
				mode: viewportConfig.mode,
				source: viewportConfig.source,
				width,
				height,
				mobile
			};
		},
		controller: "none",
		agentActive: false,
		get chromePid() {
			return (profile ? profile.chromePid : chrome.process?.pid) ?? null;
		},
		get url() {
			return activeTab()?.url ?? "about:blank";
		},
		get title() {
			return activeTab()?.title ?? "";
		},
		get isLoading() {
			return activeTab()?.isLoading === true;
		},
		get canGoBack() {
			return activeTab()?.canGoBack === true;
		},
		get canGoForward() {
			return activeTab()?.canGoForward === true;
		},
		get dialog() {
			return activeTab()?.dialog ?? null;
		},
		get tabs() {
			return Array.from(tabs.values(), (current) => ({
				id: current.targetId,
				url: current.url,
				title: current.title,
				isLoading: current.isLoading,
				active: current.targetId === activeTargetId
			}));
		},
		get nativeSelectCompatibility() {
			return activeTab()?.compatibility.enabled ?? nativeSelectEnabled;
		},
		get nativeSelectCompatibilityError() {
			return activeTab()?.compatibility.error ?? "";
		},
		get devtoolsOpen() {
			return activeTargetId !== null && devtools?.targetId === activeTargetId;
		},
		get scale() {
			return scale;
		},
		get copyRequest() {
			if (!copyRequest || Date.now() - copyRequest.at > 1e4) return null;
			return {
				id: copyRequest.id,
				text: copyRequest.text
			};
		},
		get problemCounts() {
			const problems = problemsOf(activeTab());
			return {
				errors: problems.filter((problem) => problem.level === "error").length,
				warnings: problems.filter((problem) => problem.level === "warning").length
			};
		},
		consoleProblems(targetId = activeTargetId, viewerLocale = null) {
			return problemsOf(tabs.get(targetId), viewerLocale).map((problem) => ({ ...problem }));
		},
		clearConsoleProblems(targetId = activeTargetId) {
			const current = tabs.get(targetId);
			if (!current) return;
			current.problems.length = 0;
			current.authNotice = null;
		}
	};
	const pageOf = (current) => ({
		cdp,
		contextId,
		targetId: current.targetId,
		sessionId: current.sessionId
	});
	const notifyTabs = () => {
		for (const listener of tabListeners) listener();
	};
	const refreshNavigation = (current) => {
		if (current.navigationRefresh) {
			current.navigationStale = true;
			return current.navigationRefresh;
		}
		current.navigationRefresh = (async () => {
			do {
				current.navigationStale = false;
				try {
					const history = await cdp.sendSession(current.sessionId, "Page.getNavigationHistory");
					const entries = Array.isArray(history.entries) ? history.entries : [];
					const index = Number.isInteger(history.currentIndex) ? history.currentIndex : -1;
					current.canGoBack = index > 0;
					current.canGoForward = index >= 0 && index < entries.length - 1;
					if (typeof entries[index]?.title === "string") current.title = entries[index].title;
					if (typeof entries[index]?.url === "string" && entries[index].url) current.url = entries[index].url;
				} catch {}
			} while (current.navigationStale && !closed && tabs.get(current.targetId) === current);
		})().finally(() => {
			current.navigationRefresh = null;
		});
		return current.navigationRefresh;
	};
	const scheduleNavigationRefresh = (current) => {
		if (current.navigationTimer) return;
		current.navigationTimer = setTimeout(() => {
			current.navigationTimer = null;
			if (tabs.get(current.targetId) === current) refreshNavigation(current);
		}, 500);
		current.navigationTimer.unref?.();
	};
	const activate = async (current) => {
		if (activeTargetId === current.targetId || tabs.get(current.targetId) !== current) return;
		const previous = activeTab();
		if (previous) inspector.endTab(previous.sessionId);
		if (devtools?.targetId) devtools.close();
		activeTargetId = current.targetId;
		activations += 1;
		current.lastActive = activations;
		contextMenu.close();
		surface.retarget();
		notifyTabs();
		await cdp.sendSession(current.sessionId, "Page.bringToFront").catch(() => {});
	};
	const removeTab = (targetId) => {
		const current = tabs.get(targetId);
		if (!current) return;
		tabs.delete(targetId);
		agentTargets.delete(targetId);
		sessions.delete(current.sessionId);
		clearTimeout(current.navigationTimer);
		contextMenu.forget(current.sessionId);
		inspector.endTab(current.sessionId);
		if (devtools?.targetId === targetId) devtools.close();
		if (activeTargetId !== targetId) {
			notifyTabs();
			return;
		}
		activeTargetId = null;
		surface.retarget();
		const fallback = tabs.get(current.openerId) ?? [...tabs.values()].reduce((best, candidate) => !best || candidate.lastActive > best.lastActive ? candidate : best, null);
		if (fallback) activate(fallback);
		else notifyTabs();
	};
	const attachTab = (targetId, openerId = null) => {
		const known = tabs.get(targetId);
		if (known) return Promise.resolve(known);
		const pending = attaching.get(targetId);
		if (pending) return pending;
		const attached = (async () => {
			const sessionId = await cdp.attach(targetId);
			if (closed) throw new Error("Browser runtime is closed");
			const current = createTab(targetId, sessionId, openerId);
			current.compatibility = createNativeSelectCompatibility({
				ensurePage: async () => pageOf(current),
				reportError: (message) => addProblem(current, {
					level: "error",
					message,
					source: "browser"
				})
			});
			tabs.set(targetId, current);
			sessions.set(sessionId, current);
			await Promise.all([
				cdp.sendSession(sessionId, "Page.enable"),
				cdp.sendSession(sessionId, "Runtime.enable"),
				cdp.sendSession(sessionId, "Log.enable"),
				cdp.sendSession(sessionId, "Runtime.addBinding", {
					name: MENU_BINDING,
					executionContextName: MENU_WORLD
				}),
				...tabUserAgent ? [cdp.sendSession(sessionId, "Emulation.setUserAgentOverride", tabUserAgent)] : [],
				...basicAuth ? [cdp.sendSession(sessionId, "Fetch.enable", {
					handleAuthRequests: true,
					patterns: [{
						urlPattern: "*",
						resourceType: "Document"
					}]
				})] : []
			]);
			await applyViewport(cdp, sessionId, runtime.viewport);
			if (nativeSelectEnabled) await current.compatibility.setEnabled(true).catch(() => {});
			await refreshNavigation(current);
			return current;
		})().finally(() => attaching.delete(targetId));
		attaching.set(targetId, attached);
		return attached;
	};
	const handleTargetEvent = (event) => {
		const info = event.params.targetInfo;
		if (event.method === "Target.targetCreated") devtools?.targetCreated(info);
		if (event.method === "Target.targetCreated" && isScopePage(info, contextId) && (!profile || tabs.has(info.openerId) || attaching.has(info.openerId))) attachTab(info.targetId, info.openerId ?? null).then(async (current) => {
			await targetCreation;
			return backgroundTargets.delete(current.targetId) ? current : activate(current);
		}).catch(() => {});
		else if (event.method === "Target.targetInfoChanged" && info) {
			const current = tabs.get(info.targetId);
			if (!current) return;
			if (typeof info.url === "string") current.url = info.url;
			if (typeof info.title === "string") current.title = info.title;
		} else if (event.method === "Target.targetDestroyed") {
			if (devtools?.targetDestroyed(event.params.targetId)) {
				surface.retarget();
				notifyTabs();
			}
			removeTab(event.params.targetId);
		} else if (event.method === "Target.detachedFromTarget") {
			const current = sessions.get(event.params.sessionId);
			if (current) removeTab(current.targetId);
		}
	};
	let actionDialogs = null;
	const answerDialog = (current, accept, promptText) => {
		current.dialog = null;
		return cdp.sendSession(current.sessionId, "Page.handleJavaScriptDialog", {
			accept,
			...promptText === void 0 ? {} : { promptText }
		});
	};
	const answerForAgent = (current) => {
		const { type, message } = current.dialog;
		const accept = type === "alert" || type === "beforeunload";
		actionDialogs?.push({
			type,
			message,
			answer: accept ? "accepted" : "dismissed"
		});
		answerDialog(current, accept).catch(() => {});
	};
	const dialogListeners = /* @__PURE__ */ new Set();
	const openDialog = (current, { type, message, defaultPrompt }) => {
		current.dialog = {
			type,
			message: boundedText(message),
			defaultPrompt: boundedText(defaultPrompt)
		};
		if (type === "beforeunload") answerDialog(current, true).catch(() => {});
		else if (runtime.agentActive) answerForAgent(current);
		else for (const listener of dialogListeners) listener();
	};
	runtime.onDialog = (listener) => {
		dialogListeners.add(listener);
		return () => dialogListeners.delete(listener);
	};
	const answerAuth = (current, params) => {
		const respond = (authChallengeResponse) => cdp.sendSession(current.sessionId, "Fetch.continueWithAuth", {
			requestId: params.requestId,
			authChallengeResponse
		}).catch(() => {});
		const challenge = params.authChallenge ?? {};
		if (challenge.source !== "Server" || !basicAuth) return void respond({ response: "CancelAuth" });
		const origin = challenge.origin;
		const rejected = current.authAnswered.has(params.requestId);
		if (rejected) basicAuth.reject(origin);
		const credentials = rejected ? null : basicAuth.lookup(origin);
		if (credentials) {
			if (current.authAnswered.size > 100) current.authAnswered.clear();
			current.authAnswered.add(params.requestId);
			current.authNotice = null;
			respond({
				response: "ProvideCredentials",
				username: credentials.username,
				password: credentials.password
			});
			return;
		}
		current.authAnswered.delete(params.requestId);
		if (params.resourceType === "Document" && params.frameId === current.mainFrameId) {
			const intake = basicAuth.challenge(origin);
			current.authNotice = {
				origin,
				rejected,
				refusalUrl: params.request?.url ?? null,
				message: authNoticeText({
					origin: intake?.origin ?? origin,
					intakeUrl: intake?.url ?? null,
					nodePath: authCommand?.nodePath ?? "node",
					entryPath: authCommand?.entryPath ?? "service/main.js",
					rejected
				})
			};
		}
		respond({ response: "CancelAuth" });
	};
	const handleEvent = (event) => {
		if (!event.sessionId) {
			handleTargetEvent(event);
			return;
		}
		const current = sessions.get(event.sessionId);
		if (!current) return;
		if (event.method === "Fetch.requestPaused") {
			cdp.sendSession(current.sessionId, "Fetch.continueRequest", { requestId: event.params.requestId }).catch(() => {});
			return;
		}
		if (event.method === "Fetch.authRequired") {
			answerAuth(current, event.params);
			return;
		}
		inspector.event(current.sessionId, event.method, event.params);
		if (event.method === "Page.frameNavigated" && event.params.frame?.id) {
			if (!event.params.frame.parentId) {
				current.mainFrameId = event.params.frame.id;
				current.problems.length = 0;
				contextMenu.forget(current.sessionId);
				current.url = event.params.frame.url;
				if (current.authNotice?.refusalUrl && current.authNotice.refusalUrl === event.params.frame.url) current.authNotice.refusalUrl = null;
				else current.authNotice = null;
				refreshNavigation(current);
			}
			current.compatibility.frameNavigated(event.params.frame.id);
		}
		if (event.method === "Page.frameDetached" && event.params.frameId) current.compatibility.frameDetached(event.params.frameId);
		if (event.method === "Page.navigatedWithinDocument" && event.params.frameId === current.mainFrameId) {
			current.url = event.params.url;
			refreshNavigation(current);
		}
		if (event.method === "Page.frameStartedLoading" && event.params.frameId === current.mainFrameId) current.isLoading = true;
		if (event.method === "Page.frameStoppedLoading" && event.params.frameId === current.mainFrameId) {
			current.isLoading = false;
			refreshNavigation(current);
		}
		if (event.method === "Page.screencastFrame") scheduleNavigationRefresh(current);
		if (event.method === "Page.javascriptDialogOpening") openDialog(current, event.params);
		if (event.method === "Page.javascriptDialogClosed") {
			current.dialog = null;
			if (current.viewportStale) applyViewport(cdp, current.sessionId, effectiveViewport()).catch(() => {});
			current.viewportStale = false;
		}
		if (event.method === "Runtime.bindingCalled" && event.params.name === "openchamberMenu") contextMenu.handleBinding(current.sessionId, event.params);
		if (event.method === "Runtime.consoleAPICalled") {
			if (event.params.type !== "warning" && event.params.type !== "error") return;
			const message = event.params.args?.map((arg) => arg.value ?? arg.description).filter(Boolean).join(" ");
			addProblem(current, {
				level: event.params.type,
				message: boundedText(message),
				source: "console"
			});
		}
		if (event.method === "Log.entryAdded") {
			const entry = event.params.entry;
			if (entry?.level !== "warning" && entry?.level !== "error") return;
			addProblem(current, {
				level: entry.level,
				message: boundedText(entry.text),
				source: boundedText(entry.source || "log", 120)
			});
		}
	};
	const start = async () => {
		let nextCdp = null;
		let nextContextId = null;
		try {
			const [proxyAddress, processInfo] = await (profile ? profile.ensure(shutdownController.signal) : Promise.all([proxy.listen(), chrome.ensure()]));
			if (closed) throw new Error("Browser runtime is closed");
			nextCdp = await connectCdp(processInfo.endpoint);
			if (profile) nextContextId = await profileContext(nextCdp);
			else {
				const context = await nextCdp.send("Target.createBrowserContext", {
					proxyServer: proxyAddress,
					proxyBypassList: "<-loopback>"
				});
				if (typeof context.browserContextId !== "string") throw new Error("Chrome returned no browser context id");
				nextContextId = context.browserContextId;
			}
			if (closed) throw new Error("Browser runtime is closed");
			cdp = nextCdp;
			contextId = nextContextId;
			tabUserAgent = processInfo.userAgentOverride ?? null;
			devtools = createDevTools({
				cdp,
				endpoint: processInfo.endpoint,
				proxyAddress,
				scopeContextId: contextId,
				sharedBrowser: profile !== null,
				onCopy: (text) => offerCopy(text, { devtools: true })
			});
			cdp.onClose(markDead);
			eventCleanup = cdp.onEvent(handleEvent);
			await cdp.send("Target.setDiscoverTargets", { discover: true });
			await applyScale();
		} catch (error) {
			if (!profile && nextContextId && nextCdp?.isOpen) await nextCdp.send("Target.disposeBrowserContext", { browserContextId: nextContextId }).catch(() => {});
			nextCdp?.close();
			throw error;
		}
	};
	const ensureStarted = async () => {
		if (closed) throw new Error("Browser runtime is closed");
		if (dead) throw dead;
		if (cdp?.isOpen && contextId) return;
		if (!startupPromise) startupPromise = start().catch((error) => {
			startupPromise = null;
			throw error;
		});
		await startupPromise;
	};
	const openTab = async ({ background = false } = {}) => {
		await ensureStarted();
		const creation = cdp.send("Target.createTarget", {
			url: "about:blank",
			browserContextId: contextId,
			newWindow: true,
			background
		}).then((target) => {
			if (typeof target.targetId !== "string") throw new Error("Chrome returned no page target id");
			if (background && !profile) backgroundTargets.add(target.targetId);
			return target;
		});
		targetCreation = creation.catch(() => {});
		const current = await attachTab((await creation).targetId);
		if (closed) throw new Error("Browser runtime is closed");
		if (!background) await activate(current);
		return current;
	};
	runtime.ensurePage = async () => {
		if (dead) throw dead;
		const current = activeTab();
		if (current) return pageOf(current);
		if (!pagePromise) pagePromise = openTab().finally(() => {
			pagePromise = null;
		});
		return pageOf(await pagePromise);
	};
	const agentTab = async (tabId) => {
		if (tabId === void 0) {
			const own = tabs.get(lastUsedTargetId) ?? tabs.get([...agentTargets].at(-1));
			if (own) return own;
			await runtime.ensurePage();
			return activeTab();
		}
		const current = tabs.get(tabId);
		if (!current) throw new Error(`This chat's browser has no tab ${JSON.stringify(String(tabId))}. Use an id from browser.snapshot's tabs.`);
		return current;
	};
	const useTab = (current) => {
		lastUsedTargetId = current.targetId;
		return pageOf(current);
	};
	runtime.agentPage = async (tabId) => useTab(await agentTab(tabId));
	runtime.surfacePage = async () => {
		const page = await runtime.ensurePage();
		return devtools?.targetId === page.targetId ? devtools.page : page;
	};
	runtime.agentOpenPage = async (tabId) => {
		const current = await agentTab(tabId);
		if (tabId !== void 0) return useTab(current);
		const opened = current.url === "about:blank" && !current.canGoBack && !current.canGoForward ? current : await openTab({ background: true });
		agentTargets.delete(opened.targetId);
		agentTargets.add(opened.targetId);
		return useTab(opened);
	};
	runtime.agentCloseTab = async (tabId) => {
		const targetId = tabId ?? [...agentTargets].at(-1);
		if (targetId === void 0) throw new Error("The agent has no tab of its own open in this chat's browser; browser.close closes only tabs browser.open opened.");
		if (!tabs.has(targetId)) throw new Error(`This chat's browser has no tab ${JSON.stringify(String(targetId))}. Use an id from browser.snapshot's tabs.`);
		if (!agentTargets.has(targetId)) throw new Error(`Tab ${JSON.stringify(targetId)} was not opened by the agent, so it stays open; browser.close closes only tabs browser.open opened.`);
		await cdp.send("Target.closeTarget", { targetId });
		removeTab(targetId);
		return targetId;
	};
	runtime.setNativeSelectCompatibility = async (enabled) => {
		await runtime.ensurePage();
		const active = activeTab();
		await active.compatibility.setEnabled(enabled);
		nativeSelectEnabled = enabled;
		await Promise.allSettled([...tabs.values()].filter((current) => current !== active).map((current) => current.compatibility.setEnabled(enabled)));
	};
	const applyViewportToTabs = async () => {
		const page = await runtime.ensurePage();
		const viewport = effectiveViewport();
		const ready = [...tabs.values()].filter((current) => {
			current.viewportStale = current.dialog !== null;
			return !current.viewportStale;
		});
		if (ready.some((current) => current.sessionId === page.sessionId)) await applyViewport(page.cdp, page.sessionId, viewport);
		await Promise.allSettled(ready.filter((current) => current.sessionId !== page.sessionId).map((current) => applyViewport(cdp, current.sessionId, viewport)));
	};
	const applyScale = async () => {
		if (requestedScale === scale || primaryScreen === false || !cdp) return;
		const next = requestedScale;
		try {
			if (!primaryScreen) {
				const [screen] = (await cdp.send("Emulation.getScreenInfos")).screenInfos;
				primaryScreen = {
					id: screen.id,
					width: screen.width,
					height: screen.height
				};
			}
			await cdp.send("Emulation.updateScreen", {
				screenId: primaryScreen.id,
				width: Math.round(primaryScreen.width * next),
				height: Math.round(primaryScreen.height * next),
				devicePixelRatio: next
			});
		} catch {
			primaryScreen ||= false;
			return;
		}
		scale = next;
		const viewport = effectiveViewport();
		await Promise.allSettled([...tabs.values()].map(async (current) => {
			if (current.dialog) {
				current.viewportStale = true;
				return;
			}
			if (viewport.mobile) await cdp.sendSession(current.sessionId, "Emulation.clearDeviceMetricsOverride");
			await applyViewport(cdp, current.sessionId, viewport);
		}));
		await devtools?.resize(devtoolsSize());
	};
	runtime.configureViewport = async ({ mode, source, width, height, mobile }) => {
		viewportConfig = {
			...viewportConfig,
			mode,
			source,
			fixed: mode === "fixed" ? {
				width,
				height
			} : viewportConfig.fixed,
			mobile: typeof mobile === "boolean" ? mobile : viewportConfig.mobile
		};
		await applyViewportToTabs();
	};
	runtime.applyAgentViewport = (mode) => {
		const preset = presetViewport(mode);
		return preset ? runtime.configureViewport({
			mode: "fixed",
			source: "agent",
			...preset
		}) : runtime.configureViewport({
			mode: "auto",
			source: "agent",
			mobile: false
		});
	};
	runtime.setPanelSize = async (size) => {
		viewportConfig = {
			...viewportConfig,
			panel: {
				width: size.width,
				height: size.height
			}
		};
		requestedScale = viewerScale(size.scale);
		await applyScale();
		if (viewportConfig.mode === "auto") await applyViewportToTabs();
		await devtools?.resize(devtoolsSize());
		const { width, height } = effectiveViewport();
		return {
			width,
			height
		};
	};
	runtime.command = async (name, parameters = {}) => {
		if (closed) throw new Error("Browser runtime is closed");
		await contextMenu.close();
		if (name === "tab-new") {
			await openTab();
			return;
		}
		if (name === "devtools") {
			if (parameters.open) {
				const page = await runtime.ensurePage();
				if (devtools.targetId === page.targetId) return;
				await devtools.open(page.targetId, {
					size: devtoolsSize(),
					colorScheme: parameters.colorScheme
				}).catch(async (error) => {
					await devtools.close();
					throw error;
				});
			} else await devtools?.close();
			surface.retarget();
			notifyTabs();
			return;
		}
		if (name === "tab-select" || name === "tab-close") {
			const selected = tabs.get(parameters.tabId);
			if (!selected) throw new PhraseError("error.tabGone");
			if (name === "tab-select") {
				await activate(selected);
				return;
			}
			await cdp.send("Target.closeTarget", { targetId: selected.targetId });
			removeTab(selected.targetId);
			return;
		}
		const page = await runtime.ensurePage();
		const current = activeTab();
		const send = (method, params) => page.cdp.sendSession(page.sessionId, method, params);
		if (name === "navigate") {
			const url = new URL(parameters.url);
			if (url.protocol !== "http:" && url.protocol !== "https:") throw new PhraseError("error.absoluteUrl");
			runtime.clearConsoleProblems();
			const result = await send("Page.navigate", { url: url.href });
			if (result.errorText) throw new PhraseError("error.navigationFailed", { reason: result.errorText });
		} else if (name === "back" || name === "forward") {
			const history = await send("Page.getNavigationHistory");
			const entry = history.entries?.[history.currentIndex + (name === "back" ? -1 : 1)];
			if (!entry) throw new PhraseError(name === "back" ? "error.nothingBack" : "error.nothingForward");
			await send("Page.navigateToHistoryEntry", { entryId: entry.id });
		} else if (name === "reload") {
			runtime.clearConsoleProblems();
			await send("Page.reload");
		} else if (name === "stop") await send("Page.stopLoading").catch(async () => {
			const world = await send("Page.createIsolatedWorld", {
				frameId: current.mainFrameId,
				worldName: "openchamber-stop"
			});
			await send("Runtime.evaluate", {
				contextId: world.executionContextId,
				expression: "window.stop()"
			});
		});
		else throw new Error(`Unsupported browser command: ${name}`);
		await refreshNavigation(current);
	};
	const execute = createBrowserActions(runtime);
	const surface = createSurface(runtime);
	let copyRequest = null;
	const offerCopy = (text, { devtools: fromDevTools = false } = {}) => {
		copyRequest = {
			id: crypto.randomUUID(),
			text: text.length > 32e3 ? null : text,
			at: Date.now(),
			devtools: fromDevTools
		};
	};
	const contextMenu = createContextMenu({
		navigationState: () => ({
			canGoBack: runtime.canGoBack,
			canGoForward: runtime.canGoForward
		}),
		readSelection: () => surface.clipboard(),
		onAction: (action, selection) => {
			if (action === "back" || action === "forward" || action === "reload") runtime.command(action).catch(() => {});
			else if (action === "copy") offerCopy(selection);
		}
	});
	runtime.contextMenu = contextMenu;
	const inspector = createInspector({ send: (sessionId, method, params) => cdp.sendSession(sessionId, method, params) });
	runtime.inspector = inspector;
	runtime.inspectorStart = async () => {
		await runtime.ensurePage();
		return inspector.start(activeTab());
	};
	runtime.perform = (action, parameters, callerSignal) => {
		if (closed) return Promise.reject(/* @__PURE__ */ new Error("Browser runtime is closed"));
		if (runtime.controller === "user") return Promise.reject(/* @__PURE__ */ new Error("The user controls the browser. Wait for them to hand control back."));
		const signal = callerSignal ? AbortSignal.any([callerSignal, shutdownController.signal]) : shutdownController.signal;
		const operation = actionQueue.catch(() => {}).then(async () => {
			signal.throwIfAborted();
			if (runtime.controller === "user") throw new Error("The user controls the browser. Wait for them to hand control back.");
			await contextMenu.close();
			runtime.agentActive = true;
			const dialogs = [];
			actionDialogs = dialogs;
			for (const current of tabs.values()) if (current.dialog) answerForAgent(current);
			try {
				const data = await execute(action, parameters, signal);
				await (tabs.get(data?.tabId ?? parameters?.tabId ?? lastUsedTargetId) ?? activeTab())?.compatibility.whenIdle();
				return dialogs.length > 0 ? {
					...data,
					dialogs
				} : data;
			} finally {
				runtime.agentActive = false;
				actionDialogs = null;
			}
		});
		actionQueue = operation;
		return operation;
	};
	runtime.answerDialog = async (accept, promptText) => {
		const current = activeTab();
		if (!current?.dialog) throw new PhraseError("error.noDialog");
		await answerDialog(current, accept, current.dialog.type === "prompt" && accept ? promptText ?? "" : void 0);
	};
	runtime.surfaceFrame = (request) => surface.frame(request);
	runtime.surfaceInput = (events, theme) => surface.input(events, theme);
	runtime.surfaceControl = (controller) => surface.control(controller);
	runtime.surfaceResize = (size) => surface.resize(size);
	runtime.surfaceClipboard = async () => {
		if (copyRequest?.devtools && copyRequest.text && Date.now() - copyRequest.at < 1e3) {
			const { text } = copyRequest;
			copyRequest = null;
			return text;
		}
		return surface.clipboard();
	};
	runtime.onDead = (listener) => {
		deathListeners.add(listener);
		return () => deathListeners.delete(listener);
	};
	runtime.onTabsChanged = (listener) => {
		tabListeners.add(listener);
		return () => tabListeners.delete(listener);
	};
	runtime.close = async () => {
		if (closed) return;
		closed = true;
		basicAuth?.close?.();
		shutdownController.abort(new DOMException("Browser runtime stopped", "AbortError"));
		let disposing = null;
		if (profile) {
			disposing = devtools?.dispose();
			let timer;
			await Promise.race([Promise.allSettled([disposing, ...cdp?.isOpen ? [...tabs.keys()].map((targetId) => cdp.send("Target.closeTarget", { targetId })) : []]), new Promise((resolve) => {
				timer = setTimeout(resolve, 5e3);
			})]);
			clearTimeout(timer);
		} else await chrome.close();
		cdp?.close();
		await (profile ? disposing : devtools?.dispose());
		await surface.close();
		inspector.close();
		await pagePromise?.catch(() => {});
		await actionQueue.catch(() => {});
		eventCleanup?.();
		for (const current of tabs.values()) clearTimeout(current.navigationTimer);
		if (profile) {
			stopWatchingChrome();
			await profile.release();
		} else await proxy.close();
		contextId = null;
		tabs.clear();
		sessions.clear();
		activeTargetId = null;
	};
	return runtime;
};
// src/dev-servers.js
var SCAN_TIMEOUT_MS = 2500;
var CACHE_TTL_MS = 3e3;
var IGNORED_PORTS = /* @__PURE__ */ new Set([
	22,
	53,
	445,
	631,
	3306,
	5432,
	6379,
	9229,
	27017
]);
var LOOPBACK_V4 = /* @__PURE__ */ new Set(["127.0.0.1", "localhost"]);
var LOOPBACK_V6 = /* @__PURE__ */ new Set(["[::1]", "::1"]);
var WILDCARD = /* @__PURE__ */ new Set([
	"*",
	"0.0.0.0",
	"[::]",
	"::"
]);
var toPort = (value) => {
	const port = Number.parseInt(String(value ?? "").trim(), 10);
	return Number.isInteger(port) && port > 0 && port <= 65535 ? port : null;
};
var loopbackHosts = (host) => {
	const value = String(host ?? "").trim().toLowerCase();
	if (WILDCARD.has(value)) return ["127.0.0.1", "::1"];
	if (LOOPBACK_V4.has(value)) return ["127.0.0.1"];
	if (LOOPBACK_V6.has(value)) return ["::1"];
	return [];
};
var splitHostPort = (value) => {
	const raw = String(value ?? "").trim();
	if (raw.startsWith("[")) {
		const close = raw.indexOf("]");
		return close === -1 || raw[close + 1] !== ":" ? null : {
			host: raw.slice(0, close + 1),
			port: raw.slice(close + 2)
		};
	}
	const separator = raw.lastIndexOf(":");
	return separator === -1 ? null : {
		host: raw.slice(0, separator),
		port: raw.slice(separator + 1)
	};
};
var parseLsofListeners = (output) => {
	const listeners = [];
	let pid = null;
	for (const line of String(output ?? "").split("\n")) if (line[0] === "p") {
		const parsed = Number.parseInt(line.slice(1), 10);
		pid = Number.isInteger(parsed) ? parsed : null;
	} else if (line[0] === "n" && !line.includes("->")) {
		const parsed = splitHostPort(line.slice(1));
		const port = toPort(parsed?.port);
		if (port !== null) listeners.push({
			port,
			pid,
			hosts: loopbackHosts(parsed.host),
			inode: null
		});
	}
	return listeners;
};
var PROC_LISTEN = "0A";
var PROC_V4 = {
	"00000000": ["127.0.0.1", "::1"],
	"0100007F": ["127.0.0.1"]
};
var PROC_V6 = {
	"00000000000000000000000000000000": ["127.0.0.1", "::1"],
	"00000000000000000000000001000000": ["::1"]
};
var parseProcListeners = (output, family) => {
	const addresses = family === 6 ? PROC_V6 : PROC_V4;
	const listeners = [];
	for (const line of String(output ?? "").split("\n")) {
		const parts = line.trim().split(/\s+/);
		if (parts.length < 10 || parts[3] !== PROC_LISTEN) continue;
		const [address, portHex] = parts[1].split(":");
		const port = Number.parseInt(portHex, 16);
		if (!Number.isInteger(port) || port <= 0 || port > 65535) continue;
		listeners.push({
			port,
			pid: null,
			hosts: addresses[address?.toUpperCase()] ?? [],
			inode: parts[9]
		});
	}
	return listeners;
};
var excludedProcesses = (parents, { selfPid, hostPid }) => {
	const excluded = /* @__PURE__ */ new Set([selfPid, hostPid]);
	for (const [pid, parent] of parents) if (parent === hostPid) excluded.add(pid);
	const pending = [selfPid];
	while (pending.length) {
		const parent = pending.pop();
		for (const [pid, candidate] of parents) if (candidate === parent && !excluded.has(pid)) {
			excluded.add(pid);
			pending.push(pid);
		}
	}
	return excluded;
};
var devServerGrants = (listeners, isExcluded) => {
	const excludedPorts = new Set(listeners.filter(isExcluded).map((listener) => listener.port));
	const grants = /* @__PURE__ */ new Map();
	for (const listener of listeners) {
		if (excludedPorts.has(listener.port) || IGNORED_PORTS.has(listener.port)) continue;
		for (const host of listener.hosts) grants.set(`${host} ${listener.port}`, {
			host,
			port: listener.port
		});
	}
	return [...grants.values()];
};
var runCommand = (spawn, command, args) => new Promise((resolve) => {
	let child;
	try {
		child = spawn(command, args, {
			windowsHide: true,
			stdio: [
				"ignore",
				"pipe",
				"ignore"
			]
		});
	} catch {
		resolve(null);
		return;
	}
	let stdout = "";
	let settled = false;
	const finish = (value) => {
		if (settled) return;
		settled = true;
		clearTimeout(timer);
		try {
			child.kill();
		} catch {}
		resolve(value);
	};
	const timer = setTimeout(() => finish(null), SCAN_TIMEOUT_MS);
	child.stdout?.on("data", (chunk) => {
		stdout += String(chunk);
	});
	child.on("error", () => finish(null));
	child.on("close", (code) => finish(code === 0 || stdout ? stdout : null));
});
var createDevServerScanner = ({ platform = process.platform, spawn: spawn$2 = spawn, files = fs$1, selfPid = process.pid, hostPid = process.ppid, now = Date.now } = {}) => {
	let cache = null;
	const processParents = async () => {
		if (platform === "linux") {
			const parents = /* @__PURE__ */ new Map();
			for (const entry of await files.readdir("/proc")) {
				if (!/^\d+$/.test(entry)) continue;
				const stat = await files.readFile(`/proc/${entry}/stat`, "utf8").catch(() => null);
				const fields = stat?.slice(stat.lastIndexOf(")") + 2).split(" ");
				const parent = Number.parseInt(fields?.[1] ?? "", 10);
				if (Number.isInteger(parent)) parents.set(Number(entry), parent);
			}
			return parents;
		}
		if (platform === "darwin") {
			const output = await runCommand(spawn$2, "ps", [
				"-A",
				"-o",
				"pid=,ppid="
			]);
			if (output === null) return null;
			return new Map(output.trim().split("\n").map((line) => line.trim().split(/\s+/).map(Number)).filter(([pid, parent]) => Number.isInteger(pid) && Number.isInteger(parent)));
		}
		return null;
	};
	const socketInodes = async (pids) => {
		const inodes = /* @__PURE__ */ new Set();
		for (const pid of pids) {
			const entries = await files.readdir(`/proc/${pid}/fd`).catch((error) => error?.code === "ENOENT" ? [] : null);
			if (entries === null) return null;
			for (const entry of entries) {
				const target = await files.readlink(`/proc/${pid}/fd/${entry}`).catch(() => "");
				const match = /^socket:\[(\d+)\]$/.exec(target);
				if (match) inodes.add(match[1]);
			}
		}
		return inodes;
	};
	const discover = async () => {
		const parents = await processParents();
		if (!parents) return [];
		const excluded = excludedProcesses(parents, {
			selfPid,
			hostPid
		});
		const lsof = await runCommand(spawn$2, "lsof", [
			"-iTCP",
			"-sTCP:LISTEN",
			"-P",
			"-n",
			"-F",
			"pcn"
		]);
		if (lsof !== null) return devServerGrants(parseLsofListeners(lsof), (listener) => listener.pid === null || excluded.has(listener.pid));
		if (platform !== "linux") return [];
		const tables = await Promise.all([["/proc/net/tcp", 4], ["/proc/net/tcp6", 6]].map(async ([path, family]) => {
			const table = await files.readFile(path, "utf8").catch(() => null);
			return table === null ? null : parseProcListeners(table, family);
		}));
		if (tables.every((table) => table === null)) return [];
		const inodes = await socketInodes(excluded);
		if (!inodes) return [];
		return devServerGrants(tables.flatMap((table) => table ?? []), (listener) => inodes.has(listener.inode));
	};
	return { async grants() {
		if (cache && now() - cache.at < CACHE_TTL_MS) return cache.grants;
		const grants = await discover().catch(() => []);
		cache = {
			at: now(),
			grants
		};
		return grants;
	} };
};
// src/project-profiles.js
var realPath = (directory) => {
	try {
		return fs.realpathSync.native(directory);
	} catch {
		return directory;
	}
};
var projectRoot = (directory) => {
	try {
		const gitFile = path.join(directory, ".git");
		const gitDir = path.resolve(directory, /^gitdir: (.+)$/m.exec(fs.readFileSync(gitFile, "utf8"))[1].trim());
		const named = path.resolve(gitDir, fs.readFileSync(path.join(gitDir, "gitdir"), "utf8").trim());
		const common = path.resolve(gitDir, fs.readFileSync(path.join(gitDir, "commondir"), "utf8").trim());
		if (realPath(named) === realPath(gitFile) && realPath(path.dirname(gitDir)) === realPath(path.join(common, "worktrees")) && path.basename(common) === ".git") return realPath(path.dirname(common));
	} catch {}
	return realPath(directory);
};
var profileId = (directory) => crypto.createHash("sha256").update(projectRoot(directory)).digest("hex").slice(0, 32);
var settle = (map, id, work) => {
	const done = Promise.all([map.get(id), work.catch(() => {})]).then(() => {});
	map.set(id, done);
	done.then(() => {
		if (map.get(id) === done) map.delete(id);
	});
	return work;
};
var createProjectProfiles = ({ root, chromePath = null, extensions = [], noSandbox = false, allowedOrigins = [], allowedNetworks = [], allowedDomains = [], configPath = null, devServers = null }) => {
	const grants = [
		...originGrants(allowedOrigins),
		...networkGrants(allowedNetworks),
		...domainGrants(allowedDomains)
	];
	const projects = /* @__PURE__ */ new Map();
	let closed = false;
	const closings = /* @__PURE__ */ new Map();
	const forgetting = /* @__PURE__ */ new Map();
	const whenSettled = (id, signal) => new Promise((resolve, reject) => {
		if (signal?.aborted) return reject(signal.reason);
		const onAbort = () => reject(signal.reason);
		signal?.addEventListener("abort", onAbort, { once: true });
		Promise.all([forgetting.get(id), closings.get(id)]).then(() => {
			signal?.removeEventListener("abort", onAbort);
			resolve();
		});
	});
	const start = (id, entry) => {
		entry.starting ??= (async () => {
			if (closed || entry.released) throw new Error("Browser runtime is closed");
			const proxyAddress = await entry.proxy.listen();
			if (entry.released) throw new Error("Browser runtime is closed");
			const chrome = createChromeProcess({
				chromePath,
				extensions,
				noSandbox,
				keptProfile: path.join(root, id),
				proxyServer: proxyAddress
			});
			entry.chrome = chrome;
			chrome.onExit(() => {
				if (entry.chrome !== chrome) return;
				entry.chrome = null;
				entry.starting = null;
				for (const listener of entry.exitListeners) listener();
			});
			try {
				return [proxyAddress, await chrome.ensure()];
			} catch (error) {
				if (entry.chrome === chrome) entry.chrome = null;
				throw error;
			}
		})().catch((error) => {
			entry.starting = null;
			throw error;
		});
		return entry.starting;
	};
	const shutdown = (id, entry) => {
		entry.shutdown ??= settle(closings, id, (async () => {
			entry.released = true;
			await entry.chrome?.close();
			await entry.starting?.catch(() => {});
			await entry.proxy.close();
		})());
		return entry.shutdown;
	};
	return {
		idOf: profileId,
		acquire(directory) {
			const id = profileId(directory);
			let entry = projects.get(id);
			if (!entry) {
				entry = {
					refs: 0,
					released: false,
					chrome: null,
					starting: null,
					exitListeners: /* @__PURE__ */ new Set(),
					proxy: createPolicyProxy({
						grants,
						configPath,
						devServerGrants: devServers ? () => devServers.grants() : null
					})
				};
				projects.set(id, entry);
			}
			entry.refs += 1;
			let released = false;
			return {
				id,
				get chromePid() {
					return entry.chrome?.process?.pid ?? null;
				},
				ensure: async (signal) => {
					await whenSettled(id, signal);
					return start(id, entry);
				},
				onExit(listener) {
					entry.exitListeners.add(listener);
					return () => entry.exitListeners.delete(listener);
				},
				async release() {
					if (released) return;
					released = true;
					entry.refs -= 1;
					if (entry.refs > 0) return;
					if (projects.get(id) === entry) projects.delete(id);
					await shutdown(id, entry);
				}
			};
		},
		kept(directory) {
			const id = profileId(directory);
			return fs.existsSync(path.join(root, id)) ? {
				id,
				project: projectRoot(directory)
			} : null;
		},
		forget(id, closeChats) {
			if (!/^[0-9a-f]{32}$/.test(id)) return Promise.reject(/* @__PURE__ */ new Error("Invalid profile id"));
			const entry = projects.get(id);
			projects.delete(id);
			return settle(forgetting, id, Promise.resolve().then(async () => {
				await closeChats();
				if (entry) await shutdown(id, entry);
				await closings.get(id);
				await fs.promises.rm(path.join(root, id), {
					recursive: true,
					force: true,
					maxRetries: 5
				});
			}));
		},
		async close() {
			closed = true;
			await Promise.all([...[...projects].map(([id, entry]) => shutdown(id, entry)), ...closings.values()]);
		}
	};
};
var setUpProjectProfiles = async ({ config, dataDir, devServers = null, log = console.error }) => {
	const root = typeof dataDir === "string" && path.isAbsolute(dataDir) ? path.join(dataDir, "profiles") : null;
	const folders = root ? await fs.promises.readdir(root, { withFileTypes: true }).catch(() => []) : [];
	await Promise.all(folders.filter((entry) => entry.isDirectory()).map((entry) => closeStrayChrome(path.join(root, entry.name))));
	if (config.projectProfiles !== true) {
		if (root && fs.existsSync(root)) {
			await fs.promises.rm(root, {
				recursive: true,
				force: true,
				maxRetries: 5
			});
			log("Deleted the Chrome profiles that projectProfiles kept, since it is off.");
		}
		return null;
	}
	if (!root) {
		log("projectProfiles needs the data folder OpenChamber gives its services (OPENCHAMBER_SERVICE_DATA_DIR); every chat gets a temporary profile instead.");
		return null;
	}
	await fs.promises.mkdir(root, {
		recursive: true,
		mode: 448
	});
	return createProjectProfiles({
		...config,
		root,
		devServers
	});
};
// src/handback-wait.js
var PROCESS_ID = crypto.randomUUID();
var closed = (id) => ({
	id,
	fired: true,
	summary: "The server browser of this chat closed before the user handed it back."
});
var startHandbackWait = (runtime, { type, session }) => {
	if (type !== "handback") return {
		ok: false,
		error: `This service has no wait "${type}".`
	};
	const scope = runtime.state().scopes.find((candidate) => candidate.sessionId === session.id && (session.directory === null || candidate.directory === session.directory));
	if (!scope) return {
		ok: false,
		error: "This chat has no server browser yet. Open the page the user needs first."
	};
	return {
		ok: true,
		state: {
			process: PROCESS_ID,
			scope: scope.id,
			handbacks: scope.handbacks
		}
	};
};
var checkHandbackWait = (runtime, { id, state }) => {
	if (state?.process !== PROCESS_ID) return closed(id);
	const scope = runtime.state().scopes.find((candidate) => candidate.id === state.scope);
	if (!scope) return closed(id);
	if (scope.handbacks > state.handbacks) return {
		id,
		fired: true,
		summary: "The user handed the server browser back."
	};
	return {
		id,
		fired: false
	};
};
// src/status-section.js
var STEP_SECONDS = 30;
var CHART_GAP_MS = 9e4;
var LABEL_MAX = 60;
var TEXT_MAX = 200;
var clip = (text, max) => text.length > max ? `${text.slice(0, max - 1)}…` : text;
var scopeKey = (id) => crypto.createHash("sha256").update(id).digest("hex").slice(0, 16);
var formatBytes = (bytes, locale) => bytes >= 1024 ** 3 ? `${formatNumber(bytes / 1024 ** 3, {
	minimumFractionDigits: 1,
	maximumFractionDigits: 1,
	locale
})} GB` : `${formatNumber(Math.max(1, Math.round(bytes / 1024 ** 2)), { locale })} MB`;
var pageHost = (url) => {
	try {
		return new URL(url).host;
	} catch {
		return "";
	}
};
var subtree = (processes, root) => {
	const children = /* @__PURE__ */ new Map();
	for (const [pid, { parent }] of processes) {
		const siblings = children.get(parent);
		if (siblings) siblings.push(pid);
		else children.set(parent, [pid]);
	}
	const seen = /* @__PURE__ */ new Set();
	const pending = [root];
	while (pending.length > 0) {
		const pid = pending.pop();
		if (seen.has(pid) || !processes.has(pid)) continue;
		seen.add(pid);
		pending.push(...children.get(pid) ?? []);
	}
	return [...seen];
};
var treeBytes = (processes, roots) => new Map(roots.filter((root) => processes.has(root)).map((root) => [root, subtree(processes, root).reduce((sum, pid) => sum + processes.get(pid).bytes, 0)]));
var UNITS = {
	B: 1,
	K: 1024,
	M: 1024 ** 2,
	G: 1024 ** 3,
	T: 1024 ** 4
};
var parseTop = (output) => {
	const processes = /* @__PURE__ */ new Map();
	for (const line of String(output ?? "").split("\n")) {
		const match = /^\s*(\d+)\s+(\d+)\s+(\d+(?:\.\d+)?)([BKMGT])[+-]?\s*$/.exec(line);
		if (match) processes.set(Number(match[1]), {
			parent: Number(match[2]),
			bytes: Math.round(Number(match[3]) * UNITS[match[4]])
		});
	}
	return processes;
};
var parsePs = (output) => {
	const processes = /* @__PURE__ */ new Map();
	for (const line of String(output ?? "").split("\n")) {
		const [pid, parent] = line.trim().split(/\s+/).map(Number);
		if (Number.isInteger(pid) && Number.isInteger(parent)) processes.set(pid, {
			parent,
			bytes: 0
		});
	}
	return processes;
};
var parseWin32 = (output) => {
	const processes = /* @__PURE__ */ new Map();
	for (const line of String(output ?? "").split(/\r?\n/)) {
		const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s*$/.exec(line);
		if (match) processes.set(Number(match[1]), {
			parent: Number(match[2]),
			bytes: Number(match[3])
		});
	}
	return processes;
};
var WIN32_PROCESS_QUERY = "Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,PrivatePageCount | ForEach-Object { '{0} {1} {2}' -f $_.ProcessId,$_.ParentProcessId,$_.PrivatePageCount }";
var createMemoryReader = ({ platform = process.platform, spawn: spawn$1 = spawn, files = fs$1 } = {}) => async (roots) => {
	if (platform === "darwin") {
		const output = await runCommand(spawn$1, "top", [
			"-l",
			"1",
			"-stats",
			"pid,ppid,mem"
		]);
		return output === null ? null : treeBytes(parseTop(output), roots);
	}
	if (platform === "win32") {
		const output = await runCommand(spawn$1, "powershell", [
			"-NoProfile",
			"-NonInteractive",
			"-Command",
			WIN32_PROCESS_QUERY
		]);
		return output === null ? null : treeBytes(parseWin32(output), roots);
	}
	if (platform !== "linux") return null;
	const output = await runCommand(spawn$1, "ps", [
		"-A",
		"-o",
		"pid=,ppid="
	]);
	if (output === null) return null;
	const processes = parsePs(output);
	for (const pid of roots.flatMap((root) => subtree(processes, root))) {
		const rollup = await files.readFile(`/proc/${pid}/smaps_rollup`, "utf8").catch((error) => error?.code === "ENOENT" ? "" : null);
		if (rollup === null || rollup === "" && roots.includes(pid)) return null;
		processes.get(pid).bytes = Number(/^Pss:\s+(\d+) kB$/m.exec(rollup)?.[1] ?? 0) * 1024;
	}
	return treeBytes(processes, roots);
};
var statusView = (state, { directory = null, memory = null, history = [], locale = "en", kept = null } = {}) => {
	const rows = [];
	const scopes = state.scopes;
	const bytesOf = (scope) => memory?.get(scope.chromePid);
	if (memory) {
		const total = [...new Set(scopes.map((scope) => scope.chromePid))].reduce((sum, pid) => sum + (memory.get(pid) ?? 0), 0);
		rows.push({
			kind: "line",
			id: "chrome",
			label: "Chrome",
			content: {
				kind: "chart",
				values: history,
				unit: "bytes",
				step: STEP_SECONDS
			},
			value: formatBytes(total, locale),
			tooltip: t("section.memory", { n: scopes.length }, locale)
		});
	}
	const own = directory ? scopes.filter((scope) => scope.directory === directory) : scopes;
	for (const scope of own) {
		const key = scopeKey(scope.id);
		const inControl = state.controller === "user" && scope.selected;
		const activity = t(scope.agentActive ? "section.agentWorking" : inControl ? "section.youControl" : "section.idle", {}, locale);
		const { errors = 0, warnings = 0 } = scope.problems ?? {};
		const tabs = scope.tabs?.length ?? 0;
		const ownChrome = scopes.every((other) => other === scope || other.chromePid !== scope.chromePid);
		const bytes = scopes.length > 1 && ownChrome ? bytesOf(scope) : void 0;
		rows.push({
			kind: "line",
			id: `browser-${key}`,
			label: clip(scope.title || pageHost(scope.url) || t("dock.newTab", {}, locale), LABEL_MAX),
			dot: scope.agentActive ? "warning" : inControl ? "accent" : "success",
			value: bytes === void 0 ? void 0 : formatBytes(bytes, locale),
			valueTone: bytes === void 0 ? void 0 : "muted",
			badge: errors > 0 ? {
				label: `✕ ${formatNumber(errors, { locale })}`,
				tone: "error"
			} : warnings > 0 ? {
				label: `⚠ ${formatNumber(warnings, { locale })}`,
				tone: "warning"
			} : void 0,
			tooltip: clip([
				activity,
				scope.url === "about:blank" ? null : scope.url,
				t("section.tabs", { n: tabs }, locale),
				t("section.chat", { id: scope.sessionId }, locale)
			].filter(Boolean).join(" · "), TEXT_MAX),
			actions: [{
				kind: "button",
				id: `close-${key}`,
				label: t("section.close", {}, locale),
				variant: "outline",
				confirm: t("section.closeConfirm", {}, locale)
			}]
		});
	}
	if (own.length === 0) rows.push({
		kind: "note",
		id: "none",
		tone: "muted",
		text: t(directory ? "section.noneInProject" : "section.noneYet", {}, locale)
	});
	if (kept) rows.push({
		kind: "line",
		id: "kept-profile",
		label: t("section.keptProfile", {}, locale),
		tooltip: clip(t("section.keptProfileTooltip", { project: kept.project }, locale), TEXT_MAX),
		actions: [{
			kind: "button",
			id: `forget-${kept.id}`,
			label: t("section.forget", {}, locale),
			variant: "outline",
			confirm: t("section.forgetConfirm", {}, locale)
		}]
	});
	return { rows };
};
var createStatusSection = ({ runtime, readMemory = createMemoryReader(), now = Date.now, profiles = null }) => {
	let memory = null;
	let history = [];
	let sampledAt = -1e400;
	let sampledPids = "";
	let sampling = null;
	const sample = (pids) => {
		const key = pids.join(" ");
		if (sampling) return sampling;
		if (now() - sampledAt < STEP_SECONDS * 1e3 && key === sampledPids) return Promise.resolve();
		sampling = (async () => {
			const at = now();
			const next = pids.length > 0 ? await readMemory(pids).catch(() => null) : null;
			if (!next || next.size === 0) {
				memory = null;
				history = [];
			} else {
				if (at - sampledAt > CHART_GAP_MS) history = [];
				memory = next;
				history = [...history, [...next.values()].reduce((sum, bytes) => sum + bytes, 0)].slice(-60);
			}
			sampledAt = at;
			sampledPids = key;
		})().finally(() => {
			sampling = null;
		});
		return sampling;
	};
	return {
		async view(directory, locale) {
			await sample([...new Set(runtime.state().scopes.map((scope) => scope.chromePid).filter(Number.isInteger))]);
			const kept = directory && profiles ? profiles.kept(directory) : null;
			return statusView(runtime.state(), {
				directory,
				memory,
				history,
				locale,
				kept
			});
		},
		async act(id) {
			const forget = profiles ? /^forget-([0-9a-f]{32})$/.exec(id) : null;
			if (forget) {
				const [, profileId] = forget;
				await profiles.forget(profileId, () => Promise.all(runtime.state().scopes.filter((scope) => profiles.idOf(scope.directory) === profileId).map((scope) => runtime.closeScope(scope.id).catch(() => {})))).catch((error) => {
					throw new PhraseError("error.forgetFailed", { reason: error.message });
				});
				return;
			}
			const scope = runtime.state().scopes.find((candidate) => id === `close-${scopeKey(candidate.id)}`);
			if (!scope) throw new PhraseError("error.alreadyClosed");
			await runtime.closeScope(scope.id);
		}
	};
};
// src/service.js
var BODY_MAX_BYTES = 17825792;
var json = (response, status, body) => {
	const bytes = Buffer.from(JSON.stringify(body));
	response.writeHead(status, {
		"content-type": "application/json; charset=utf-8",
		"content-length": bytes.length
	});
	response.end(bytes);
};
var text = (response, status, body) => {
	response.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
	response.end(body);
};
var authorized = (request, token) => {
	const header = request.headers.authorization;
	if (typeof header !== "string" || !header.startsWith("Bearer ")) return false;
	const provided = Buffer.from(header.slice(7));
	const expected = Buffer.from(token);
	return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
};
var withScheme = (address) => {
	if (/^[a-z][a-z\d+.-]*:\/\//i.test(address)) return address;
	const host = address.split(/[/?#]/, 1)[0].replace(/:\d*$/, "").replace(/^\[(.*)\]$/, "$1").toLowerCase();
	return `${host === "localhost" || net.isIP(host) ? "http" : "https"}://${address}`;
};
var readBody = async (request) => {
	const contentLength = Number(request.headers["content-length"] ?? 0);
	if (Number.isFinite(contentLength) && contentLength > BODY_MAX_BYTES) throw new Error("Request body is too large");
	const chunks = [];
	let length = 0;
	for await (const chunk of request) {
		length += chunk.length;
		if (length > BODY_MAX_BYTES) throw new Error("Request body is too large");
		chunks.push(chunk);
	}
	return Buffer.concat(chunks, length).toString("utf8");
};
var queryInteger = (url, name, fallback, maximum) => {
	const raw = url.searchParams.get(name);
	if (raw === null) return fallback;
	if (!/^\d+$/.test(raw)) return null;
	const value = Number(raw);
	return Number.isSafeInteger(value) && value <= maximum ? value : null;
};
var errorMessage = (error, locale = "en") => {
	if (error instanceof PhraseError) return error.say(locale);
	if (error instanceof DOMException && error.name === "AbortError") return t("error.cancelled", {}, locale);
	if (error instanceof DOMException && error.name === "TimeoutError") return t("error.timeout", {}, locale);
	if (error instanceof Error && error.message.trim()) return error.message;
	return t("error.unknown", {}, locale);
};
var surfaceTitleHeader = (value) => Array.from(String(value ?? ""), (character) => {
	const codePoint = character.codePointAt(0);
	if (codePoint <= 31 || codePoint >= 127 && codePoint <= 159) return " ";
	if (codePoint > 255) return "?";
	return character;
}).join("").trim().slice(0, 200);
var readObjectBody = async (request) => {
	try {
		const parsed = JSON.parse(await readBody(request));
		return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
};
var stringProperty = (value, name) => typeof value?.[name] === "string" && value[name].length > 0 ? value[name] : null;
var generationProperty = (value) => Number.isInteger(value?.generation) && value.generation >= 0 ? value.generation : null;
var viewportDimension = (value) => Number.isInteger(value) && value >= 1 && value <= 3840;
var readViewportRequest = (value) => {
	if (typeof value?.mobile !== "boolean") return null;
	if (value.mode === "auto") return {
		mode: "auto",
		mobile: value.mobile
	};
	if (value.mode !== "fixed" || !viewportDimension(value.width) || !viewportDimension(value.height)) return null;
	return {
		mode: "fixed",
		width: value.width,
		height: value.height,
		mobile: value.mobile
	};
};
var dockErrorStatus = (error) => {
	const message = errorMessage(error);
	if (/surface is idle|browser view changed|answer to its dialog/i.test(message)) return 409;
	if (/no browser scope|no longer exists|no longer open/i.test(message)) return 404;
	return 400;
};
var INSPECTOR_STATUS = Object.freeze({
	UNAVAILABLE: 409,
	AGENT_ACTIVE: 409,
	DIALOG_OPEN: 409,
	INVALID_REQUEST: 400,
	CAPTURE_GONE: 410,
	REQUEST_GONE: 410,
	EVALUATION_FAILED: 422,
	EVALUATION_TIMEOUT: 422,
	REQUEST_FAILED: 502,
	CAPTURE_FAILED: 502
});
var identityProperty = (value, name) => {
	const found = stringProperty(value, name);
	return found && found.length <= 128 ? found : null;
};
var viewerOf = (request) => {
	const viewer = request.headers[SURFACE_VIEWER_HEADER];
	return typeof viewer === "string" && viewer.length > 0 && viewer.length <= 128 ? viewer : null;
};
var frameSeqOf = (request) => {
	const value = request.headers[SURFACE_FRAME_SEQ_HEADER];
	return typeof value === "string" && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null;
};
var dockAccess = (request) => ({
	viewer: request.headers["x-surface-viewer-controls"] === "1" ? viewerOf(request) : null,
	frameSeq: frameSeqOf(request)
});
var handleInspector = async (runtime, operation, request, url) => {
	if (operation === "events") {
		const captureId = url.searchParams.get("captureId");
		const after = queryInteger(url, "after", 0, Number.MAX_SAFE_INTEGER);
		if (request.method !== "GET" || !captureId || captureId.length > 128 || after === null) return null;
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
var createService = ({ runtime, token, port = 0, profiles = null, basicAuth = null }) => {
	if (!runtime?.perform || !runtime?.close) throw new Error("createService requires a browser runtime");
	if (typeof token !== "string" || token.length === 0) throw new Error("createService requires a bearer token");
	if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("Service port must be from 0 to 65535");
	const activeRequests = /* @__PURE__ */ new Set();
	const status = createStatusSection({
		runtime,
		profiles
	});
	let listening = false;
	let closePromise = null;
	const handle = async (request, response, signal) => {
		const url = new URL(request.url ?? "/", "http://127.0.0.1");
		if (basicAuth && request.method === "POST" && url.pathname.startsWith("/basic-auth/") && request.headers.origin === void 0) {
			const id = url.pathname.slice(BASIC_AUTH_PATH_PREFIX.length);
			const origin = Number(request.headers["content-length"]) <= 8192 && /^[\w-]{43}$/.test(id) ? basicAuth.accept(id, await readObjectBody(request)) : null;
			return origin ? json(response, 200, {
				ok: true,
				origin
			}) : text(response, 404, "Not found\n");
		}
		if (!authorized(request, token)) return text(response, 401, "Unauthorized\n");
		const locale = pickLocale(url.searchParams.get("locale"));
		if (request.method === "GET" && url.pathname === "/health") return json(response, 200, { ok: true });
		if (request.method === "POST" && url.pathname === "/browser-control") {
			const parsed = readBrowserProviderRequest(await readBody(request));
			if (!parsed) return text(response, 400, "Invalid browser provider request\n");
			try {
				const deadline = AbortSignal.timeout((parsed.action === "browser.open" ? BROWSER_PROVIDER_OPEN_TIMEOUT_MS : BROWSER_PROVIDER_ACTION_TIMEOUT_MS) - 2e3);
				return json(response, 200, {
					ok: true,
					data: await runtime.perform(parsed.action, parsed.parameters, AbortSignal.any([signal, deadline]), parsed.context)
				});
			} catch (error) {
				return json(response, 200, {
					ok: false,
					error: errorMessage(error)
				});
			}
		}
		if (request.method === "POST" && url.pathname === "/session-events") {
			const parsed = readSessionEventRequest(await readBody(request));
			if (!parsed) return text(response, 400, "Invalid session event\n");
			const { type, session } = parsed.event;
			if (type === "session-archived" || type === "session-deleted") for (const scope of runtime.state().scopes.filter((candidate) => candidate.sessionId === session.id)) runtime.closeScope(scope.id).catch(() => {});
			return json(response, 200, { ok: true });
		}
		if (request.method === "POST" && url.pathname === "/waits/start") {
			const parsed = readWaitStartRequest(await readBody(request));
			if (!parsed) return text(response, 400, "Invalid wait start request\n");
			return json(response, 200, startHandbackWait(runtime, parsed.wait));
		}
		if (request.method === "POST" && url.pathname === "/waits/check") {
			const parsed = readWaitCheckRequest(await readBody(request));
			if (!parsed) return text(response, 400, "Invalid wait check request\n");
			return json(response, 200, { results: parsed.waits.map((wait) => checkHandbackWait(runtime, wait)) });
		}
		if (url.pathname === "/status" && request.method === "GET") return json(response, 200, await status.view(url.searchParams.get("directory") || null, locale));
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
		if (request.method === "GET" && url.pathname === "/browser/state") return json(response, 200, runtime.state(access, {
			problems: url.searchParams.get("problems") === "1",
			locale
		}));
		if (request.method === "POST" && url.pathname === "/browser/scope") {
			const body = await readObjectBody(request);
			const directory = stringProperty(body, "directory");
			const sessionId = stringProperty(body, "sessionId");
			const generation = generationProperty(body);
			if (!directory || directory.length > 4096 || !sessionId || sessionId.length > 256 || generation === null) return text(response, 400, "directory, sessionId, and generation are required\n");
			try {
				await runtime.openScope({
					directory,
					sessionId
				}, generation, access);
				return json(response, 200, runtime.state(access, { locale }));
			} catch (error) {
				return json(response, dockErrorStatus(error), {
					ok: false,
					error: errorMessage(error, locale)
				});
			}
		}
		if (request.method === "POST" && url.pathname === "/browser/select") {
			const body = await readObjectBody(request);
			const id = stringProperty(body, "scopeId");
			const generation = generationProperty(body);
			if (!id || generation === null) return text(response, 400, "scopeId and generation are required\n");
			try {
				await runtime.selectScope(id, generation, access);
				return json(response, 200, runtime.state(access, { locale }));
			} catch (error) {
				return json(response, dockErrorStatus(error), {
					ok: false,
					error: errorMessage(error, locale)
				});
			}
		}
		if (request.method === "POST" && url.pathname === "/browser/navigate") {
			const body = await readObjectBody(request);
			const target = stringProperty(body, "url");
			const generation = generationProperty(body);
			if (!target || generation === null) return text(response, 400, "url and generation are required\n");
			try {
				await runtime.navigate(withScheme(target), generation, access);
				return json(response, 200, runtime.state(access, { locale }));
			} catch (error) {
				return json(response, dockErrorStatus(error), {
					ok: false,
					error: errorMessage(error, locale)
				});
			}
		}
		if (request.method === "POST" && [
			"/browser/back",
			"/browser/forward",
			"/browser/reload",
			"/browser/stop"
		].includes(url.pathname)) {
			const generation = generationProperty(await readObjectBody(request));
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
					error: errorMessage(error, locale)
				});
			}
		}
		const tabOperation = request.method === "POST" ? /^\/browser\/tabs\/(new|select|close)$/.exec(url.pathname)?.[1] : null;
		if (tabOperation) {
			const body = await readObjectBody(request);
			const generation = generationProperty(body);
			const tabId = stringProperty(body, "tabId");
			if (generation === null || tabOperation !== "new" && !tabId) return text(response, 400, "generation is required, and tabId to select or close a tab\n");
			try {
				if (tabOperation === "new") await runtime.newTab(generation, access);
				else if (tabOperation === "select") await runtime.selectTab(tabId, generation, access);
				else await runtime.closeTab(tabId, generation, access);
				return json(response, 200, runtime.state(access, { locale }));
			} catch (error) {
				return json(response, dockErrorStatus(error), {
					ok: false,
					error: errorMessage(error, locale)
				});
			}
		}
		if (request.method === "POST" && url.pathname === "/browser/viewer") {
			const body = await readObjectBody(request);
			const ratio = body?.devicePixelRatio;
			const theme = body?.theme === void 0 ? void 0 : readMenuTheme(body.theme);
			const validRatio = typeof ratio === "number" && Number.isFinite(ratio) && ratio >= .25 && ratio <= 8;
			if (ratio !== void 0 && !validRatio || theme === null || ratio === void 0 && theme === void 0) return text(response, 400, "Send devicePixelRatio from 0.25 to 8, a host theme, or both\n");
			if (theme) runtime.setViewerTheme({
				...theme,
				locale
			});
			if (validRatio) await runtime.setDevicePixelRatio(ratio);
			return json(response, 200, runtime.state());
		}
		if (request.method === "POST" && url.pathname === "/browser/viewport") {
			const body = await readObjectBody(request);
			const generation = generationProperty(body);
			const viewport = readViewportRequest(body);
			if (generation === null || !viewport) return text(response, 400, `generation, mode, and mobile are required, and a fixed size needs width and height from 1 to ${MAX_VIEWPORT_DIMENSION}\n`);
			try {
				await runtime.setViewport(viewport, generation, access);
				return json(response, 200, runtime.state(access, { locale }));
			} catch (error) {
				return json(response, dockErrorStatus(error), {
					ok: false,
					error: errorMessage(error, locale)
				});
			}
		}
		if (request.method === "POST" && url.pathname === "/browser/type") {
			const body = await readBody(request);
			const parsed = readSurfaceInputBatch(body);
			const generation = parsed ? generationProperty(JSON.parse(body)) : null;
			if (!parsed?.events.length || generation === null || parsed.events.some((event) => event.type !== "text" && event.type !== "key")) return text(response, 400, "generation and a batch of text and key events are required\n");
			try {
				await runtime.typeText(parsed.events, generation, access);
				response.writeHead(204);
				return response.end();
			} catch (error) {
				return json(response, dockErrorStatus(error), {
					ok: false,
					error: errorMessage(error, locale)
				});
			}
		}
		if (request.method === "POST" && url.pathname === "/browser/devtools") {
			const body = await readObjectBody(request);
			const generation = generationProperty(body);
			if (typeof body?.open !== "boolean" || generation === null) return text(response, 400, "open and generation are required\n");
			try {
				await runtime.setDevTools(body.open, generation, access);
				return json(response, 200, runtime.state(access, { locale }));
			} catch (error) {
				return json(response, dockErrorStatus(error), {
					ok: false,
					error: errorMessage(error, locale)
				});
			}
		}
		if (request.method === "POST" && url.pathname === "/browser/dialog") {
			const body = await readObjectBody(request);
			const generation = generationProperty(body);
			const answer = body?.text === void 0 || typeof body.text === "string" ? body?.text : null;
			if (typeof body?.accept !== "boolean" || generation === null || answer === null) return text(response, 400, "accept and generation are required, and text is a string\n");
			try {
				await runtime.answerDialog(body.accept, answer, generation, access);
				return json(response, 200, runtime.state(access, { locale }));
			} catch (error) {
				return json(response, dockErrorStatus(error), {
					ok: false,
					error: errorMessage(error, locale)
				});
			}
		}
		if (request.method === "POST" && url.pathname === "/browser/select-compatibility") {
			const body = await readObjectBody(request);
			const generation = generationProperty(body);
			const enabled = body?.enabled === true || body?.enabled === false ? body.enabled : null;
			if (enabled === null || generation === null) return text(response, 400, "enabled and generation are required\n");
			try {
				await runtime.setNativeSelectCompatibility(enabled, generation, access);
				return json(response, 200, runtime.state(access, { locale }));
			} catch (error) {
				return json(response, dockErrorStatus(error), {
					ok: false,
					error: errorMessage(error, locale)
				});
			}
		}
		const inspectorOperation = /^\/inspector\/(start|events|clear|stop|evaluate|request)$/.exec(url.pathname)?.[1];
		if (inspectorOperation) try {
			const result = await handleInspector(runtime, inspectorOperation, request, url);
			if (result === null) return json(response, 400, {
				ok: false,
				code: "INVALID_REQUEST",
				error: new InspectorError("INVALID_REQUEST").say(locale)
			});
			return json(response, 200, result);
		} catch (error) {
			if (!(error instanceof InspectorError)) throw error;
			return json(response, INSPECTOR_STATUS[error.code] ?? 400, {
				ok: false,
				code: error.code,
				error: error.say(locale)
			});
		}
		if (request.method === "GET" && url.pathname === "/surface/frame") {
			const after = queryInteger(url, "after", 0, Number.MAX_SAFE_INTEGER);
			const wait = queryInteger(url, "wait", 0, SURFACE_FRAME_WAIT_MS);
			if (after === null || wait === null) return text(response, 400, "Invalid frame query\n");
			const frame = await runtime.surfaceFrame({
				after,
				wait,
				signal
			});
			if (!frame) {
				response.writeHead(204);
				return response.end();
			}
			const headers = {
				"content-type": frame.mime,
				"content-length": frame.bytes.length,
				[SURFACE_SEQ_HEADER]: String(frame.sequence),
				[SURFACE_WIDTH_HEADER]: String(frame.width),
				[SURFACE_HEIGHT_HEADER]: String(frame.height)
			};
			const title = surfaceTitleHeader(frame.title);
			if (title) headers[SURFACE_TITLE_HEADER] = title;
			if (runtime.agentActive) headers[SURFACE_AGENT_ACTIVE_HEADER] = "1";
			response.writeHead(200, headers);
			return response.end(frame.bytes);
		}
		if (request.method === "POST" && url.pathname === "/surface/input") {
			const parsed = readSurfaceInputBatch(await readBody(request));
			if (!parsed) return text(response, 400, "Invalid surface input batch\n");
			try {
				await runtime.surfaceInput(parsed.events, {
					viewer: viewerOf(request),
					frameSeq: access.frameSeq
				});
			} catch (error) {
				if (!/browser view changed/i.test(errorMessage(error))) throw error;
				response.writeHead(409);
				return response.end();
			}
			response.writeHead(204);
			return response.end();
		}
		if (request.method === "POST" && url.pathname === "/surface/control") {
			const parsed = readSurfaceControlNotice(await readBody(request));
			if (!parsed) return text(response, 400, "Invalid surface control notice\n");
			await runtime.surfaceControl(parsed.controller, parsed.viewer ?? null);
			response.writeHead(204);
			return response.end();
		}
		if (request.method === "POST" && url.pathname === "/surface/resize") {
			const parsed = readSurfaceResizeRequest(await readBody(request));
			if (!parsed) return text(response, 400, "Invalid surface resize request\n");
			return json(response, 200, await runtime.surfaceResize(parsed));
		}
		if (request.method === "GET" && url.pathname === "/surface/clipboard") {
			const copied = await runtime.surfaceClipboard();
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
		request.once("aborted", () => controller.abort(new DOMException("Request aborted", "AbortError")));
		response.once("close", () => {
			activeRequests.delete(controller);
			if (!response.writableEnded) controller.abort(new DOMException("Client disconnected", "AbortError"));
		});
		handle(request, response, controller.signal).catch((error) => {
			activeRequests.delete(controller);
			if (!response.headersSent) json(response, 500, {
				ok: false,
				error: errorMessage(error)
			});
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
			return value && typeof value === "object" ? {
				host: "127.0.0.1",
				port: value.port
			} : null;
		},
		close() {
			if (closePromise) return closePromise;
			closePromise = (async () => {
				for (const controller of activeRequests) controller.abort(new DOMException("Service stopped", "AbortError"));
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
		}
	};
};
// src/session-marks.js
var MARK = Object.freeze({
	icon: "computer",
	tone: "info",
	text: "A browser is open for this chat"
});
var REFUSED = /* @__PURE__ */ new Set([
	400,
	403,
	404
]);
var createSessionMarks = ({ host }) => {
	const marked = /* @__PURE__ */ new Set();
	let wanted = /* @__PURE__ */ new Set();
	let refused = false;
	let queue = Promise.resolve();
	const reconcile = async () => {
		while (!refused) {
			const sessionId = [...wanted].find((id) => !marked.has(id)) ?? [...marked].find((id) => !wanted.has(id));
			if (!sessionId) return;
			const add = wanted.has(sessionId);
			try {
				await host.setMark({ sessionId }, add ? MARK : null);
			} catch (error) {
				if (REFUSED.has(error?.status)) refused = true;
				return;
			}
			if (add) marked.add(sessionId);
			else marked.delete(sessionId);
		}
	};
	return { sync(sessionIds) {
		wanted = new Set(sessionIds);
		queue = queue.then(reconcile);
		return queue;
	} };
};
// src/main.js
var readPort = (value) => {
	const port = Number(value);
	if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("OPENCHAMBER_SERVICE_PORT must be an integer from 1 to 65535");
	return port;
};
var startService = async ({ env = process.env, configPath, runtime } = {}) => {
	const token = env.OPENCHAMBER_SERVICE_TOKEN;
	if (typeof token !== "string" || token.length === 0) throw new Error("OPENCHAMBER_SERVICE_TOKEN is required");
	const config = loadConfig({
		entryUrl: import.meta.url,
		configPath
	});
	if (!runtime) await removeAbandonedProfiles();
	const devServers = config.discoverDevServers ? createDevServerScanner() : null;
	const marks = env["OPENCHAMBER_HOST_CALLBACK_URL"] ? createSessionMarks({ host: createServiceHost({ env }) }) : null;
	const profiles = await setUpProjectProfiles({
		config,
		dataDir: env[OPENCHAMBER_SERVICE_DATA_DIR],
		devServers
	});
	const basicAuth = createBasicAuthStore({
		entries: config.basicAuth,
		handover: config.basicAuthHandover
	});
	const authCommand = {
		nodePath: /^node(\.exe)?$/i.test(path.basename(process.execPath)) ? process.execPath : "node",
		entryPath: fileURLToPath(import.meta.url)
	};
	const auth = () => ({
		basicAuth: basicAuth.enabled ? basicAuth.scope() : null,
		authCommand
	});
	const service = createService({
		runtime: runtime ?? createBrowserManager({
			createRuntime: profiles ? (context) => createBrowserRuntime({
				...config,
				devServers,
				...auth(),
				profile: profiles.acquire(context.directory)
			}) : () => createBrowserRuntime({
				...config,
				devServers,
				...auth()
			}),
			...marks ? { onSessionsChanged: (sessionIds) => marks.sync(sessionIds) } : {},
			...config.idleMinutes ? { idleMs: config.idleMinutes * 6e4 } : {},
			...config.maxScopes ? { maxScopes: config.maxScopes } : {}
		}),
		token,
		port: readPort(env.OPENCHAMBER_SERVICE_PORT),
		profiles,
		basicAuth: config.basicAuthHandover ? basicAuth : null
	});
	const address = await service.listen();
	if (address) basicAuth.setIntakeBase(`http://${address.host}:${address.port}`);
	return service;
};
var real = (value) => {
	try {
		return fs.realpathSync.native(value);
	} catch {
		return path.resolve(value);
	}
};
var samePath = (left, right) => {
	const [a, b] = [real(left), real(right)];
	return process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
};
var isMain = Boolean(process.argv[1]) && samePath(process.argv[1], fileURLToPath(import.meta.url));
if (isMain && process.argv[2] === "basic-auth") runBasicAuthCommand(process.argv.slice(3)).then((code) => {
	process.exitCode = code;
});
else if (isMain) startService().then((service) => {
	let stopping = false;
	const stop = () => {
		if (stopping) return;
		stopping = true;
		service.close().finally(() => process.exit(0));
	};
	process.once("SIGINT", stop);
	process.once("SIGTERM", stop);
}).catch((error) => {
	console.error(error instanceof Error ? error.message : String(error));
	process.exitCode = 1;
});
export { createBrowserManager, createBrowserRuntime, createService, startService };
