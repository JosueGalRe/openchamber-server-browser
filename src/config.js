import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { domainToASCII, fileURLToPath } from "node:url";
import { parseBasicAuthEntry } from "./basic-auth.js";
import { isPrivateAddress } from "./policy-proxy.js";

const HTTP_PROTOCOLS = new Set(["http:", "https:"]);

const parseAllowedOrigin = (value, index) => {
  if (typeof value !== "string" || value.trim() !== value || value.length === 0) {
    throw new Error(`config.allowedOrigins[${index}] must be a non-empty origin`);
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`config.allowedOrigins[${index}] is not a valid URL origin`);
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
      `config.allowedOrigins[${index}] must be an http(s) origin without credentials, path, query, or hash`,
    );
  }
  return url.origin;
};

const parsePorts = (value, label) => {
  if (!Array.isArray(value) || value.length === 0)
    throw new Error(`${label}.ports must be a non-empty array`);
  return Object.freeze(
    value.map((entry, index) => {
      const range = typeof entry === "string" ? /^(\d+)(?:-(\d+))?$/.exec(entry) : null;
      const [first, last] = range
        ? [Number(range[1]), Number(range[2] ?? range[1])]
        : [entry, entry];
      if (
        !Number.isInteger(first) ||
        !Number.isInteger(last) ||
        first < 1 ||
        last > 65_535 ||
        first > last
      ) {
        throw new Error(`${label}.ports[${index}] must be a port or a "first-last" range`);
      }
      return Object.freeze([first, last]);
    }),
  );
};

const parseAllowedNetwork = (value, index) => {
  const label = `config.allowedNetworks[${index}]`;
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object with cidr and ports`);
  }
  const cidr = typeof value.cidr === "string" ? /^([\d.]+)\/(\d+)$/.exec(value.cidr) : null;
  const prefix = Number(cidr?.[2]);
  if (!cidr || !net.isIPv4(cidr[1]) || prefix < 8 || prefix > 32 || !isPrivateAddress(cidr[1])) {
    throw new Error(
      `${label}.cidr must be a private or loopback IPv4 block from /8 to /32, such as 192.168.1.0/24`,
    );
  }
  return Object.freeze({
    cidr: value.cidr,
    address: cidr[1],
    prefix,
    ports: parsePorts(value.ports, label),
  });
};

const DOMAIN_PATTERN =
  /^(?=.{1,253}$)(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/;

const parseAllowedDomain = (value, index) => {
  const label = `config.allowedDomains[${index}]`;
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${label} must be an object with domain and ports`);
  }
  // Chrome asks for a Unicode name in its xn-- form; domainToASCII gives "" for what it can't convert.
  const domain =
    typeof value.domain === "string" ? domainToASCII(value.domain.trim()).replace(/\.$/, "") : "";
  if (!DOMAIN_PATTERN.test(domain) || net.isIP(domain)) {
    throw new Error(
      `${label}.domain must be a DNS name with at least two labels, such as intranet.example`,
    );
  }
  return Object.freeze({ domain, ports: parsePorts(value.ports, label) });
};

// A day keeps a forgotten browser from holding its Chrome indefinitely.
const MAX_IDLE_MINUTES = 24 * 60;
// Each scope is a whole Chrome process.
const MAX_SCOPES = 16;

const parseBound = (value, label, max) => {
  if (value === undefined) return null;
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new Error(`${label} must be a whole number from 1 to ${max}`);
  }
  return value;
};

export const extensionRootFrom = (entryUrl) =>
  path.resolve(path.dirname(fileURLToPath(entryUrl)), "..");

export const parseConfig = (value) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("config.json must contain an object");
  }
  const chromePath = value.chromePath;
  if (
    chromePath !== undefined &&
    (typeof chromePath !== "string" || chromePath.trim().length === 0)
  ) {
    throw new Error("config.chromePath must be a non-empty string when provided");
  }
  if (value.allowedOrigins !== undefined && !Array.isArray(value.allowedOrigins)) {
    throw new Error("config.allowedOrigins must be an array");
  }
  if (value.allowedNetworks !== undefined && !Array.isArray(value.allowedNetworks)) {
    throw new Error("config.allowedNetworks must be an array");
  }
  if (value.allowedDomains !== undefined && !Array.isArray(value.allowedDomains)) {
    throw new Error("config.allowedDomains must be an array");
  }
  if (value.discoverDevServers !== undefined && typeof value.discoverDevServers !== "boolean") {
    throw new Error("config.discoverDevServers must be true or false");
  }
  if (value.noSandbox !== undefined && typeof value.noSandbox !== "boolean") {
    throw new Error("config.noSandbox must be true or false");
  }
  if (value.projectProfiles !== undefined && typeof value.projectProfiles !== "boolean") {
    throw new Error("config.projectProfiles must be true or false");
  }
  // A bad entry is logged and skipped at each launch, so one mistake does not stop the service.
  if (value.extensions !== undefined && !Array.isArray(value.extensions)) {
    throw new Error("config.extensions must be an array of extension folder paths");
  }
  const idleMinutes = parseBound(value.idleMinutes, "config.idleMinutes", MAX_IDLE_MINUTES);
  const maxScopes = parseBound(value.maxScopes, "config.maxScopes", MAX_SCOPES);
  const allowedOrigins = (value.allowedOrigins ?? []).map(parseAllowedOrigin);
  if (value.basicAuth !== undefined && !Array.isArray(value.basicAuth)) {
    throw new Error("config.basicAuth must be an array");
  }
  if (value.basicAuthHandover !== undefined && typeof value.basicAuthHandover !== "boolean") {
    throw new Error("config.basicAuthHandover must be true or false");
  }
  return Object.freeze({
    basicAuth: Object.freeze((value.basicAuth ?? []).map(parseBasicAuthEntry)),
    basicAuthHandover: value.basicAuthHandover === true,
    chromePath: chromePath?.trim() ?? null,
    allowedOrigins: Object.freeze([...new Set(allowedOrigins)]),
    allowedNetworks: Object.freeze((value.allowedNetworks ?? []).map(parseAllowedNetwork)),
    allowedDomains: Object.freeze((value.allowedDomains ?? []).map(parseAllowedDomain)),
    discoverDevServers: value.discoverDevServers === true,
    noSandbox: value.noSandbox === true,
    // Present only when on, so the default configuration is exactly the one before the option.
    ...(value.projectProfiles === true ? { projectProfiles: true } : {}),
    extensions: Object.freeze(
      (value.extensions ?? []).map((entry) => (typeof entry === "string" ? entry.trim() : entry)),
    ),
    idleMinutes,
    maxScopes,
  });
};

export const loadConfig = ({ entryUrl = import.meta.url, configPath } = {}) => {
  const resolvedPath = configPath ?? path.join(extensionRootFrom(entryUrl), "config.json");
  let value = {};
  try {
    value = JSON.parse(fs.readFileSync(resolvedPath, "utf8"));
  } catch (error) {
    if (error instanceof SyntaxError)
      throw new Error(`Invalid JSON in ${resolvedPath}: ${error.message}`, { cause: error });
    if (error?.code !== "ENOENT") throw error;
  }
  return Object.freeze({ ...parseConfig(value), configPath: resolvedPath });
};

export const originGrants = (allowedOrigins) =>
  allowedOrigins.map((origin) => {
    const url = new URL(origin);
    return {
      host: url.hostname,
      port: Number(url.port || (url.protocol === "https:" ? 443 : 80)),
      protocol: url.protocol,
    };
  });

export const domainGrants = (allowedDomains) =>
  allowedDomains.map(({ domain, ports }) => ({ domain, ports }));

export const networkGrants = (allowedNetworks) =>
  allowedNetworks.map(({ address, prefix, ports }) => {
    const block = new net.BlockList();
    block.addSubnet(address, prefix, "ipv4");
    return { block, ports };
  });
