// HTTP authentication (Basic, Digest, NTLM) for the pages the service opens.
// Chrome runs headless and shows no sign-in dialog, so the service answers the
// challenge itself, with credentials from config.json or ones the user handed
// over through the intake route. Credentials stay in this process's memory and
// never reach a page, the agent, or a log.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const BASIC_AUTH_PATH_PREFIX = "/basic-auth/";
const CHALLENGE_TTL_MS = 15 * 60_000;
const MAX_CHALLENGES = 32;
const FIELD_MAX = 1_024;
const HTTP_PROTOCOLS = new Set(["http:", "https:"]);

export const parseBasicAuthEntry = (value, index) => {
  const label = `config.basicAuth[${index}]`;
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object with origin, username and passwordFile`);
  }
  let url;
  try {
    url = new URL(value.origin);
  } catch {
    throw new Error(`${label}.origin is not a valid URL origin`);
  }
  if (
    !HTTP_PROTOCOLS.has(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `${label}.origin must be an http(s) origin without credentials, path, query, or hash`,
    );
  }
  if (
    typeof value.username !== "string" ||
    value.username.length === 0 ||
    value.username.length > FIELD_MAX
  ) {
    throw new Error(`${label}.username must be a non-empty string`);
  }
  if (typeof value.passwordFile !== "string" || !path.isAbsolute(value.passwordFile)) {
    throw new Error(`${label}.passwordFile must be an absolute path`);
  }
  return Object.freeze({
    origin: url.origin,
    username: value.username,
    passwordFile: value.passwordFile,
  });
};

const originOf = (value) => {
  try {
    const url = new URL(value);
    return HTTP_PROTOCOLS.has(url.protocol) ? url.origin : null;
  } catch {
    return null;
  }
};

// The variables the basic-auth command reads an origin's credentials from.
// openchamber_secret hands a field the user let the chat remember, or saved,
// to the next command that names the same variable, without a card; a name of
// its own per origin keeps one site's password from answering another's
// challenge. 128 bits of the origin's SHA-256, so no origin can be ground to
// another's names, which stay within OpenChamber's 64 characters.
export const basicAuthEnv = (origin) => {
  const hash = crypto.createHash("sha256").update(origin).digest("hex").slice(0, 32).toUpperCase();
  return {
    username: `SERVER_BROWSER_USERNAME_${hash}`,
    password: `SERVER_BROWSER_PASSWORD_${hash}`,
  };
};

const readPasswordFile = (file) => {
  try {
    return fs.readFileSync(file, "utf8").replace(/\r?\n$/, "");
  } catch {
    return null;
  }
};

// One store per service: config.json's credentials and the intake route. Each
// chat's browser gets its own scope() with the credentials its user handed
// over, which no other chat's browser sees and which go when it closes. The
// hand-over is on only when config.json turns it on.
export const createBasicAuthStore = ({
  entries = [],
  handover = false,
  now = () => Date.now(),
} = {}) => {
  const challenges = new Map();
  let intakeBase = null;

  const prune = () => {
    const time = now();
    for (const [id, challenge] of challenges) if (challenge.expires <= time) challenges.delete(id);
  };
  const intakeUrl = (id) => `${intakeBase}${BASIC_AUTH_PATH_PREFIX}${id}`;

  const scope = () => {
    const given = new Map();
    let closed = false;
    const owner = {
      given,
      get closed() {
        return closed;
      },
    };
    return {
      lookup(origin) {
        const key = originOf(origin);
        if (!key) return null;
        const handed = given.get(key);
        if (handed) return { ...handed, from: "user" };
        const entry = entries.find((candidate) => candidate.origin === key);
        if (!entry) return null;
        const password = readPasswordFile(entry.passwordFile);
        return password === null ? null : { username: entry.username, password, from: "config" };
      },
      // Chrome asked again after the stored credentials, so the server refused them.
      reject(origin) {
        const key = originOf(origin);
        if (key) given.delete(key);
      },
      // A one-time address that takes credentials for this origin, for this
      // scope. Whoever knows it can only hand credentials over, never read any.
      challenge(origin) {
        const key = originOf(origin);
        if (!handover || closed || !key || !intakeBase) return null;
        prune();
        for (const [id, challenge] of challenges) {
          if (challenge.owner === owner && challenge.origin === key)
            return { id, url: intakeUrl(id), origin: key };
        }
        // Each chat's addresses count apart, so a page cycling origins drops only its own chat's oldest.
        const own = [...challenges].filter(([, challenge]) => challenge.owner === owner);
        if (own.length >= MAX_CHALLENGES) challenges.delete(own[0][0]);
        const id = crypto.randomBytes(32).toString("base64url");
        challenges.set(id, { origin: key, owner, expires: now() + CHALLENGE_TTL_MS });
        return { id, url: intakeUrl(id), origin: key };
      },
      close() {
        closed = true;
        given.clear();
        for (const [id, challenge] of challenges)
          if (challenge.owner === owner) challenges.delete(id);
      },
    };
  };

  return {
    enabled: handover || entries.length > 0,
    // The service's own loopback address, once it listens.
    setIntakeBase(base) {
      intakeBase = base;
    },
    scope,
    // Credentials posted for another origin than the address was made for are
    // the ones the user gave for that other site: they never go to this one.
    accept(id, body) {
      prune();
      const challenge = challenges.get(id);
      if (!challenge || challenge.owner.closed) return null;
      const { origin, username, password } = body ?? {};
      if (origin !== challenge.origin) return null;
      if (typeof username !== "string" || typeof password !== "string") return null;
      if (username.length === 0 || username.length > FIELD_MAX || password.length > FIELD_MAX)
        return null;
      challenges.delete(id);
      challenge.owner.given.set(challenge.origin, { username, password });
      return challenge.origin;
    },
  };
};

// The text the agent reads in consoleProblems when a page asks for a sign-in
// that the service cannot answer.
export const authNoticeText = ({ origin, intakeUrl, nodePath, entryPath, rejected }) => {
  const first = rejected
    ? `${origin} refused the username and password the browser had.`
    : `${origin} asks for a username and password (HTTP authentication), and the browser has none for it.`;
  if (!intakeUrl) return `${first} Add it to basicAuth in the extension's config.json.`;
  const names = basicAuthEnv(origin);
  // A remembered field would go back without a card, and the site refuse it again.
  const forget = rejected
    ? "First call openchamber_secret with action secret.forget, so the card asks the user again instead of reusing what this chat remembered; if the card offers saved fields, tell the user the site refused them. "
    : "";
  return (
    `${first} ${forget}Ask the user for them with the openchamber_secret tool, action secret.run: program ${JSON.stringify(nodePath)}, ` +
    `args ${JSON.stringify([entryPath, "basic-auth", origin, intakeUrl])}, inputs with env ${names.username} for the username and ${names.password} for the password, labeled with ${origin}. ` +
    "Then open the page again. Never ask for the password in the chat."
  );
};

// `node service/main.js basic-auth <origin> <intake url>`: what secret.run
// runs. It reads the origin's credentials from its environment and hands them
// to the service, which takes them only if the address is for that origin.
export const runBasicAuthCommand = async (args, env = process.env) => {
  const [origin, intakeUrl] = args;
  let url;
  try {
    url = new URL(intakeUrl);
  } catch {
    url = null;
  }
  if (
    typeof origin !== "string" ||
    originOf(origin) !== origin ||
    !url ||
    url.protocol !== "http:" ||
    url.hostname !== "127.0.0.1" ||
    !url.pathname.startsWith(BASIC_AUTH_PATH_PREFIX)
  ) {
    console.error(
      "Usage: basic-auth <origin> <the http://127.0.0.1 address>, both as the browser notice gives them",
    );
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
    body: JSON.stringify({ origin, username, password }),
  }).catch((error) => ({ ok: false, status: 0, error }));
  if (response.ok) {
    console.log("The browser has the credentials. Open the page again.");
    return 0;
  }
  console.error(
    response.status === 404
      ? `That address expired, was used, or is not for ${origin}. Open the page again for a new one.`
      : `The browser service did not answer (${response.status || response.error?.message}).`,
  );
  return 1;
};
