// The chat's Work Status section. OpenChamber polls
// `GET /status` and draws these rows itself; a button posts `{ id }` back.
import { spawn as spawnProcess } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import { runCommand } from "./dev-servers.js";
import { formatNumber } from "./shared/i18n.ts";
import { t } from "./messages.ts";
import { PhraseError } from "./phrase.js";

// Memory is sampled every 30 seconds, since `top` costs about half a second of
// CPU, and at once when a browser opens or closes. The chart keeps half an hour.
const STEP_SECONDS = 30;
const CHART_POINTS = 60;
// After a longer gap, such as a hidden section, the chart starts over.
const CHART_GAP_MS = 3 * STEP_SECONDS * 1_000;
const LABEL_MAX = 60;
const TEXT_MAX = 200;

const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

// Row and control ids must match /^[a-z][a-z0-9-]{0,39}$/, and scope ids are JSON.
const scopeKey = (id) => crypto.createHash("sha256").update(id).digest("hex").slice(0, 16);

const formatBytes = (bytes, locale) =>
  bytes >= 1024 ** 3
    ? `${formatNumber(bytes / 1024 ** 3, { minimumFractionDigits: 1, maximumFractionDigits: 1, locale })} GB`
    : `${formatNumber(Math.max(1, Math.round(bytes / 1024 ** 2)), { locale })} MB`;

const pageHost = (url) => {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
};

const subtree = (processes, root) => {
  const children = new Map();
  for (const [pid, { parent }] of processes) {
    const siblings = children.get(parent);
    if (siblings) siblings.push(pid);
    else children.set(parent, [pid]);
  }
  const seen = new Set();
  const pending = [root];
  while (pending.length > 0) {
    const pid = pending.pop();
    if (seen.has(pid) || !processes.has(pid)) continue;
    seen.add(pid);
    pending.push(...(children.get(pid) ?? []));
  }
  return [...seen];
};

// pid → { parent, bytes } gives each Chrome's bytes with everything under it.
// A Chrome missing from the table is left out.
export const treeBytes = (processes, roots) =>
  new Map(
    roots
      .filter((root) => processes.has(root))
      .map((root) => [
        root,
        subtree(processes, root).reduce((sum, pid) => sum + processes.get(pid).bytes, 0),
      ]),
  );

const UNITS = { B: 1, K: 1024, M: 1024 ** 2, G: 1024 ** 3, T: 1024 ** 4 };

// `top -l 1 -stats pid,ppid,mem` on macOS. MEM is the physical footprint
// Activity Monitor shows.
export const parseTop = (output) => {
  const processes = new Map();
  for (const line of String(output ?? "").split("\n")) {
    const match = /^\s*(\d+)\s+(\d+)\s+(\d+(?:\.\d+)?)([BKMGT])[+-]?\s*$/.exec(line);
    if (match)
      processes.set(Number(match[1]), {
        parent: Number(match[2]),
        bytes: Math.round(Number(match[3]) * UNITS[match[4]]),
      });
  }
  return processes;
};

// `ps -A -o pid=,ppid=`, whose sizes come from /proc afterwards.
export const parsePs = (output) => {
  const processes = new Map();
  for (const line of String(output ?? "").split("\n")) {
    const [pid, parent] = line.trim().split(/\s+/).map(Number);
    if (Number.isInteger(pid) && Number.isInteger(parent)) processes.set(pid, { parent, bytes: 0 });
  }
  return processes;
};

// `pid ppid bytes` lines from Win32_Process, with PrivatePageCount as the
// bytes: the private memory Task Manager shows as a process's commit size.
export const parseWin32 = (output) => {
  const processes = new Map();
  for (const line of String(output ?? "").split(/\r?\n/)) {
    const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s*$/.exec(line);
    if (match)
      processes.set(Number(match[1]), { parent: Number(match[2]), bytes: Number(match[3]) });
  }
  return processes;
};

// One CIM query lists every process with its parent in about half a second;
// the per-process private working set (a performance counter) takes three.
const WIN32_PROCESS_QUERY =
  "Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,PrivatePageCount" +
  " | ForEach-Object { '{0} {1} {2}' -f $_.ProcessId,$_.ParentProcessId,$_.PrivatePageCount }";

// Resident sizes would count the Chromium code every helper process shares
// once per process, about three times the real figure. macOS gets the
// footprint from `top`, Linux the proportional size from /proc, Windows the
// private bytes from Win32_Process, and other systems no figure.
export const createMemoryReader =
  ({ platform = process.platform, spawn = spawnProcess, files = fs } = {}) =>
  async (roots) => {
    if (platform === "darwin") {
      const output = await runCommand(spawn, "top", ["-l", "1", "-stats", "pid,ppid,mem"]);
      return output === null ? null : treeBytes(parseTop(output), roots);
    }
    if (platform === "win32") {
      const output = await runCommand(spawn, "powershell", [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        WIN32_PROCESS_QUERY,
      ]);
      return output === null ? null : treeBytes(parseWin32(output), roots);
    }
    if (platform !== "linux") return null;
    const output = await runCommand(spawn, "ps", ["-A", "-o", "pid=,ppid="]);
    if (output === null) return null;
    const processes = parsePs(output);
    for (const pid of roots.flatMap((root) => subtree(processes, root))) {
      // A helper that just exited counts nothing. A Chrome without the file
      // (a kernel before 4.14) or one we may not read leaves the figure out.
      const rollup = await files
        .readFile(`/proc/${pid}/smaps_rollup`, "utf8")
        .catch((error) => (error?.code === "ENOENT" ? "" : null));
      if (rollup === null || (rollup === "" && roots.includes(pid))) return null;
      processes.get(pid).bytes = Number(/^Pss:\s+(\d+) kB$/m.exec(rollup)?.[1] ?? 0) * 1024;
    }
    return treeBytes(processes, roots);
  };

// The host sends the project directory but not the chat, so the rows are the
// project's browsers. Memory is per browser only when there is more than one,
// and only for a browser with a Chrome of its own: with projectProfiles on, a
// project's chats share one. kept is the project's kept profile, if any.
export const statusView = (
  state,
  { directory = null, memory = null, history = [], locale = "en", kept = null } = {},
) => {
  const rows = [];
  const scopes = state.scopes;
  const bytesOf = (scope) => memory?.get(scope.chromePid);
  if (memory) {
    const total = [...new Set(scopes.map((scope) => scope.chromePid))].reduce(
      (sum, pid) => sum + (memory.get(pid) ?? 0),
      0,
    );
    rows.push({
      kind: "line",
      id: "chrome",
      label: "Chrome",
      content: { kind: "chart", values: history, unit: "bytes", step: STEP_SECONDS },
      value: formatBytes(total, locale),
      tooltip: t("section.memory", { n: scopes.length }, locale),
    });
  }
  const own = directory ? scopes.filter((scope) => scope.directory === directory) : scopes;
  for (const scope of own) {
    const key = scopeKey(scope.id);
    const inControl = state.controller === "user" && scope.selected;
    const activity = t(
      scope.agentActive
        ? "section.agentWorking"
        : inControl
          ? "section.youControl"
          : "section.idle",
      {},
      locale,
    );
    const { errors = 0, warnings = 0 } = scope.problems ?? {};
    const tabs = scope.tabs?.length ?? 0;
    const ownChrome = scopes.every(
      (other) => other === scope || other.chromePid !== scope.chromePid,
    );
    const bytes = scopes.length > 1 && ownChrome ? bytesOf(scope) : undefined;
    rows.push({
      kind: "line",
      id: `browser-${key}`,
      label: clip(scope.title || pageHost(scope.url) || t("dock.newTab", {}, locale), LABEL_MAX),
      dot: scope.agentActive ? "warning" : inControl ? "accent" : "success",
      value: bytes === undefined ? undefined : formatBytes(bytes, locale),
      valueTone: bytes === undefined ? undefined : "muted",
      badge:
        errors > 0
          ? { label: `✕ ${formatNumber(errors, { locale })}`, tone: "error" }
          : warnings > 0
            ? { label: `⚠ ${formatNumber(warnings, { locale })}`, tone: "warning" }
            : undefined,
      tooltip: clip(
        [
          activity,
          scope.url === "about:blank" ? null : scope.url,
          t("section.tabs", { n: tabs }, locale),
          t("section.chat", { id: scope.sessionId }, locale),
        ]
          .filter(Boolean)
          .join(" · "),
        TEXT_MAX,
      ),
      actions: [
        {
          kind: "button",
          id: `close-${key}`,
          label: t("section.close", {}, locale),
          variant: "outline",
          // The host shows this in the button itself.
          confirm: t("section.closeConfirm", {}, locale),
        },
      ],
    });
  }
  if (own.length === 0) {
    rows.push({
      kind: "note",
      id: "none",
      tone: "muted",
      text: t(directory ? "section.noneInProject" : "section.noneYet", {}, locale),
    });
  }
  if (kept) {
    rows.push({
      kind: "line",
      id: "kept-profile",
      label: t("section.keptProfile", {}, locale),
      tooltip: clip(t("section.keptProfileTooltip", { project: kept.project }, locale), TEXT_MAX),
      actions: [
        {
          kind: "button",
          id: `forget-${kept.id}`,
          label: t("section.forget", {}, locale),
          variant: "outline",
          confirm: t("section.forgetConfirm", {}, locale),
        },
      ],
    });
  }
  return { rows };
};

export const createStatusSection = ({
  runtime,
  readMemory = createMemoryReader(),
  now = Date.now,
  profiles = null,
}) => {
  let memory = null;
  let history = [];
  let sampledAt = -Infinity;
  let sampledPids = "";
  let sampling = null;

  // Reads never touch a scope, so the section does not keep browsers alive.
  // Windows reading at the same time share one sample.
  const sample = (pids) => {
    const key = pids.join(" ");
    if (sampling) return sampling;
    if (now() - sampledAt < STEP_SECONDS * 1_000 && key === sampledPids) return Promise.resolve();
    sampling = (async () => {
      const at = now();
      const next = pids.length > 0 ? await readMemory(pids).catch(() => null) : null;
      if (!next || next.size === 0) {
        memory = null;
        history = [];
      } else {
        if (at - sampledAt > CHART_GAP_MS) history = [];
        memory = next;
        history = [...history, [...next.values()].reduce((sum, bytes) => sum + bytes, 0)].slice(
          -CHART_POINTS,
        );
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
      await sample([
        ...new Set(
          runtime
            .state()
            .scopes.map((scope) => scope.chromePid)
            .filter(Number.isInteger),
        ),
      ]);
      const kept = directory && profiles ? profiles.kept(directory) : null;
      return statusView(runtime.state(), { directory, memory, history, locale, kept });
    },
    async act(id) {
      // Forget closes the project's browsers, whose Chrome then stops, and deletes its profile.
      const forget = profiles ? /^forget-([0-9a-f]{32})$/.exec(id) : null;
      if (forget) {
        const [, profileId] = forget;
        await profiles
          .forget(profileId, () =>
            Promise.all(
              runtime
                .state()
                .scopes.filter((scope) => profiles.idOf(scope.directory) === profileId)
                .map((scope) => runtime.closeScope(scope.id).catch(() => {})),
            ),
          )
          .catch((error) => {
            throw new PhraseError("error.forgetFailed", { reason: error.message });
          });
        return;
      }
      const scope = runtime
        .state()
        .scopes.find((candidate) => id === `close-${scopeKey(candidate.id)}`);
      if (!scope) throw new PhraseError("error.alreadyClosed");
      await runtime.closeScope(scope.id);
    },
  };
};
