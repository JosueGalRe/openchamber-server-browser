import { connectHost } from "@openchamber/sdk";
import {
  applyHostReady,
  mountBanner,
  mountButton,
  mountEmpty,
  mountSearchField,
  mountTabs,
} from "@openchamber/sdk/ui";
import { formatDate, formatNumber } from "./i18n.ts";
import { followHostLocale, withLocale } from "./locale.js";
import { t } from "./messages.ts";

const host = connectHost();
const root = document.querySelector("#root");
if (!root) throw new Error("Missing inspector root");

// Labels set once are set again in a new language, with the rows already drawn.
const relabels = [];
const translated = (apply) => {
  relabels.push(apply);
  apply();
};
followHostLocale(host, () => {
  for (const apply of relabels) apply();
});

const POLL_MS = 500;
const RETRY_MS = 2_000;
const MAX_CONSOLE_ROWS = 1_000;
const MAX_NETWORK_ROWS = 500;
const MAX_EXPRESSION_CHARS = 16_000;
const LEVELS = Object.freeze({
  debug: "inspector.debug",
  info: "inspector.info",
  log: "inspector.log",
  warning: "inspector.warning",
  error: "inspector.error",
});
const EVALUATION_ERRORS = Object.freeze({
  EVALUATION_TIMEOUT: "inspector.evaluationTimeout",
  EVALUATION_FAILED: "inspector.evaluationFailed",
  INVALID_REQUEST: "inspector.busy",
});
const REQUEST_ERRORS = Object.freeze({
  REQUEST_GONE: "inspector.requestGone",
  REQUEST_FAILED: "inspector.requestFailed",
});
const BODY_STATES = Object.freeze({
  "not-requested": "inspector.bodyNotRequested",
  unavailable: "inspector.bodyUnavailable",
  unsupported: "inspector.bodyUnsupported",
});

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

// Errors from the service carry a code the page acts on; host failures such
// as a stopped service carry the SDK's own code.
const call = async (method, path, { query, body } = {}) => {
  const result = await host.serviceRequest(
    withLocale({
      method,
      path,
      ...(query ? { query } : {}),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
  let value = null;
  try {
    value = JSON.parse(result.body);
  } catch {}
  if (result.status === 200) return value;
  throw Object.assign(
    new Error(value?.error ?? t("inspector.serviceStatus", { status: result.status })),
    { code: value?.code ?? "SERVICE_ERROR" },
  );
};

const lastSegment = (url) => {
  try {
    const { pathname, host: urlHost } = new URL(url);
    return pathname.split("/").filter(Boolean).at(-1) ?? urlHost;
  } catch {
    return url;
  }
};

const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${formatNumber(bytes)} B`;
  const tenth = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, tenth)} KB`;
  return `${formatNumber(bytes / (1024 * 1024), tenth)} MB`;
};

const formatTime = (timestamp) =>
  formatDate(timestamp, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

// Header.
const header = element("header", "header");
const titleRow = element("div", "title-row");
const status = element("p", "status");
status.setAttribute("role", "status");
status.setAttribute("aria-live", "polite");
const heading = element("h1", "");
titleRow.append(heading, status);
const toolbar = element("div", "toolbar");
const tabsHost = element("div");
const filterHost = element("div", "filter");
const clearHost = element("div");
const dropped = element("span", "dropped");
toolbar.append(tabsHost, filterHost, clearHost, dropped);
const hint = element("p", "hint");
header.append(titleRow, toolbar, hint);
const bannerHost = element("div", "banner");

// Views.
const body = element("main", "body");
const emptyHost = element("div", "empty");
emptyHost.hidden = true;
const emptyState = mountEmpty(emptyHost, { title: "", body: "" });

const consoleView = element("section", "view console-view");
const consoleList = element("div", "console-list");
consoleList.setAttribute("role", "log");
const repl = element("form", "repl");
const expressionInput = element("textarea", "mono");
expressionInput.rows = 2;
expressionInput.spellcheck = false;
const replError = element("p", "repl-error");
replError.setAttribute("role", "alert");
const replActions = element("div", "repl-actions");
const previousHost = element("div");
const nextHost = element("div");
const runHost = element("div");
const runHint = element("p", "hint");
replActions.append(previousHost, nextHost, runHost, runHint);
repl.append(expressionInput, replError, replActions);
consoleView.append(consoleList, repl);

const networkView = element("section", "view network-view");
networkView.hidden = true;
const networkLayout = element("div", "network-layout");
const networkList = element("div", "network-list");
networkList.tabIndex = 0;
networkList.setAttribute("role", "listbox");
const networkHead = element("div", "network-head");
networkHead.setAttribute("aria-hidden", "true");
const columns = [
  "inspector.method",
  "inspector.status",
  "inspector.url",
  "inspector.type",
  "inspector.size",
  "inspector.time",
];
for (const label of columns) networkHead.append(element("span", "", label));
networkList.append(networkHead);
const details = element("aside", "details");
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

// State.
let captureId = null;
let cursor = 0;
let view = "console";
let filter = "";
let polling = false;
let starting = false;
let timer = null;
let tabLabel = "";
let noticeUntil = 0;
let droppedConsole = 0;
let droppedNetwork = 0;
let consoleCount = 0;
let running = false;
let selectedRequest = null;
let detailsToken = 0;
const networkRows = new Map();
const history = [];
let historyIndex = 0;

const tabs = mountTabs(tabsHost, {
  items: [
    { id: "console", label: t("inspector.console"), count: 0 },
    { id: "network", label: t("inspector.network"), count: 0 },
  ],
  activeId: view,
  onChange: (next) => {
    view = next;
    consoleView.hidden = view !== "console";
    networkView.hidden = view !== "network";
    tabs.update({ activeId: view });
    renderCounts();
  },
});

const filterField = mountSearchField(filterHost, {
  value: "",
  placeholder: t("inspector.filter"),
  label: t("inspector.filterLabel"),
  onChange: (value) => {
    filter = value.trim().toLowerCase();
    filterField.update({ value });
    for (const row of consoleList.children) row.hidden = !matches(row);
    for (const entry of networkRows.values()) entry.element.hidden = !matches(entry.element);
  },
});

const matches = (node) => !filter || node.dataset.search.includes(filter);

// The SDK rebuilds the tabs on update, which drops a click in progress and the
// keyboard focus, so polling repaints them only when a count changes.
let tabCounts = "";
const renderCounts = () => {
  const counts = `${consoleCount} ${networkRows.size}`;
  if (counts !== tabCounts) {
    tabCounts = counts;
    const focusedId = tabsHost.contains(document.activeElement)
      ? document.activeElement.dataset.id
      : null;
    tabs.update({
      items: [
        { id: "console", label: t("inspector.console"), count: consoleCount },
        { id: "network", label: t("inspector.network"), count: networkRows.size },
      ],
    });
    for (const tab of tabsHost.querySelectorAll('[role="tab"]'))
      if (tab.dataset.id === focusedId) tab.focus();
  }
  const omitted = view === "console" ? droppedConsole : droppedNetwork;
  dropped.textContent = omitted > 0 ? t("inspector.omitted", { n: omitted }) : "";
};

// What the status says is kept as a function, so a new language says it again.
let statusText = () => t("inspector.starting");
const setStatus = (text) => {
  if (Date.now() < noticeUntil) return;
  statusText = text;
  status.textContent = text();
};

let banner = null;
let bannerProps = null;
const showBanner = (props) => {
  banner?.dispose();
  bannerProps = props;
  banner = props ? mountBanner(bannerHost, props()) : null;
};

// Drawn rows keep the keys of their words.
const say = (node, key) => {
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
  for (const node of consoleList.querySelectorAll("[data-say]"))
    node.textContent = t(node.dataset.say);
  for (const node of consoleList.querySelectorAll("[data-say-label]"))
    node.setAttribute("aria-label", t(node.dataset.sayLabel));
});

const showEmpty = (empty) => {
  emptyHost.hidden = !empty;
  consoleView.hidden = empty || view !== "console";
  networkView.hidden = empty || view !== "network";
};

// Console.
const appendConsole = (row) => {
  const pinned = consoleList.scrollHeight - consoleList.scrollTop - consoleList.clientHeight < 24;
  const item = element("div", "console-row");
  const kind = row.kind ?? "message";
  item.dataset.kind = kind;
  item.dataset.level = row.isError ? "error" : (row.level ?? "log");
  const level = element("span", "level");
  if (kind === "message") say(level, LEVELS[row.level] ?? LEVELS.log);
  else {
    level.textContent = kind === "command" ? "›" : "‹";
    level.dataset.sayLabel =
      kind === "command"
        ? "inspector.command"
        : row.isError
          ? "inspector.errorResult"
          : "inspector.result";
    level.setAttribute("aria-label", t(level.dataset.sayLabel));
  }
  const text = element("pre", "text mono", row.text);
  const meta = element("span", "meta");
  if (row.truncated) meta.append(say(element("span", "tag"), "inspector.truncated"));
  if (row.source) {
    const source = element(
      "span",
      "",
      `${lastSegment(row.source)}${Number.isInteger(row.line) ? `:${row.line + 1}` : ""}`,
    );
    source.title = row.source;
    meta.append(source);
  }
  if (row.timestamp) meta.append(element("span", "", formatTime(row.timestamp)));
  item.append(level, text, meta);
  item.dataset.search = `${row.text}\n${row.source ?? ""}`.toLowerCase();
  item.hidden = !matches(item);
  consoleList.append(item);
  while (consoleList.childElementCount > MAX_CONSOLE_ROWS) consoleList.firstElementChild.remove();
  if (pinned) consoleList.scrollTop = consoleList.scrollHeight;
};

const clearConsole = () => {
  consoleList.replaceChildren();
  consoleCount = 0;
};

// Network.
const statusLabel = (row) => {
  if (row.state === "pending") return t("inspector.pending");
  if (row.state === "failed") return t("inspector.failed");
  return row.status === null ? "" : String(row.status);
};

const milliseconds = (duration) =>
  Number.isFinite(duration) ? t("inspector.milliseconds", { ms: Math.round(duration) }) : "";

const renderNetworkRow = (entry) => {
  const { row } = entry;
  const cells = [
    element("span", "mono", row.method),
    element("span", "status", statusLabel(row)),
    element("span", "mono", row.url),
    element(
      "span",
      "",
      row.fromCache ? t("inspector.cached", { type: row.resourceType }) : row.resourceType,
    ),
    element("span", "numeric", formatBytes(row.encodedBytes)),
    element("span", "numeric", milliseconds(row.durationMs)),
  ];
  cells[1].title = row.failureText ?? row.statusText ?? "";
  cells[2].title = row.url;
  entry.element.replaceChildren(...cells);
  entry.element.dataset.state = row.state;
  entry.element.dataset.search = `${row.method} ${statusLabel(row)} ${row.url}`.toLowerCase();
  entry.element.setAttribute("aria-label", `${row.method} ${row.url} ${statusLabel(row)}`);
  entry.element.hidden = !matches(entry.element);
};

const upsertNetwork = (row) => {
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

const clearNetwork = () => {
  for (const entry of networkRows.values()) entry.element.remove();
  networkRows.clear();
  closeDetails();
};

// Request details.
const generalSection = element("section");
const requestHeadersSection = element("section");
const responseHeadersSection = element("section");
const bodiesSection = element("section");
const detailsTitle = element("h2", "mono");
const closeDetailsButton = element("button", "icon-button", "✕");
closeDetailsButton.type = "button";
translated(() => {
  closeDetailsButton.title = t("inspector.closeDetails");
  closeDetailsButton.setAttribute("aria-label", closeDetailsButton.title);
});
const detailsHead = element("div", "details-head");
detailsHead.append(detailsTitle, closeDetailsButton);
details.append(
  detailsHead,
  generalSection,
  requestHeadersSection,
  responseHeadersSection,
  bodiesSection,
);

const pairs = (entries) => {
  const list = element("dl", "pairs");
  for (const [name, value] of entries)
    list.append(element("dt", "", name), element("dd", "", value));
  return list;
};

const renderGeneral = (row) => {
  detailsTitle.textContent = row.url;
  const unavailable = t("inspector.unavailable");
  generalSection.replaceChildren(
    element("h3", "", t("inspector.general")),
    pairs([
      [t("inspector.method"), row.method],
      [t("inspector.url"), row.url],
      [
        t("inspector.status"),
        row.status === null ? statusLabel(row) : `${row.status} ${row.statusText}`.trim(),
      ],
      [t("inspector.type"), row.resourceType || unavailable],
      [t("inspector.contentType"), row.mimeType || unavailable],
      [
        t("inspector.state"),
        t(
          row.state === "complete"
            ? "inspector.complete"
            : row.state === "failed"
              ? "inspector.failed"
              : "inspector.pending",
        ),
      ],
      [t("inspector.duration"), milliseconds(row.durationMs) || unavailable],
      [t("inspector.transferred"), formatBytes(row.encodedBytes) || unavailable],
      [t("inspector.fromCache"), t(row.fromCache ? "common.yes" : "common.no")],
      ...(row.failureText ? [[t("inspector.failure"), row.failureText]] : []),
    ]),
  );
};

const headerSection = (section, title, headers) => {
  section.replaceChildren(
    element("h3", "", title),
    headers.length
      ? pairs(headers.map(({ name, value }) => [name, value]))
      : element("p", "note", t("inspector.noHeaders")),
  );
};

const renderBodies = (result, loading = false) => {
  const load = element("div");
  bodiesSection.replaceChildren(element("h3", "", t("inspector.bodies")), load);
  mountButton(load, {
    label: t("inspector.loadBodies"),
    size: "sm",
    variant: "outline",
    loading,
    disabled: loading || result?.bodyState === "available",
    onClick: () => loadDetails(selectedRequest, true),
  });
  if (!result) return;
  if (result.bodyState !== "available") {
    bodiesSection.append(
      element("p", "note", BODY_STATES[result.bodyState] ? t(BODY_STATES[result.bodyState]) : ""),
    );
    return;
  }
  for (const [label, text] of [
    ["inspector.requestBody", result.requestBody],
    ["inspector.responseBody", result.responseBody],
  ]) {
    bodiesSection.append(element("h3", "", t(label)));
    bodiesSection.append(
      text === null
        ? element("p", "note", t("inspector.noBody"))
        : element("pre", "body-text mono", text),
    );
  }
  if (result.truncated) bodiesSection.append(element("p", "note", t("inspector.previewTruncated")));
};

const loadDetails = async (entryId, includeBody) => {
  const token = ++detailsToken;
  if (includeBody) renderBodies(null, true);
  try {
    const result = await call("POST", "/inspector/request", {
      body: { captureId, entryId, includeBody },
    });
    if (token !== detailsToken || selectedRequest !== entryId) return;
    headerSection(requestHeadersSection, t("inspector.requestHeaders"), result.requestHeaders);
    headerSection(responseHeadersSection, t("inspector.responseHeaders"), result.responseHeaders);
    renderBodies(result);
  } catch (error) {
    if (token !== detailsToken || selectedRequest !== entryId) return;
    renderBodies(null);
    bodiesSection.append(
      element(
        "p",
        "note",
        REQUEST_ERRORS[error.code] ? t(REQUEST_ERRORS[error.code]) : error.message,
      ),
    );
  }
};

const selectRequest = (entryId) => {
  const entry = networkRows.get(entryId);
  if (!entry) return;
  if (selectedRequest)
    networkRows.get(selectedRequest)?.element.setAttribute("aria-selected", "false");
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
  if (selectedRequest)
    networkRows.get(selectedRequest)?.element.setAttribute("aria-selected", "false");
  selectedRequest = null;
  detailsToken += 1;
  details.hidden = true;
  networkLayout.classList.remove("with-details");
  networkList.removeAttribute("aria-activedescendant");
}

// The open request's details are drawn again, from a fresh read.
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
  const next =
    event.key === "ArrowDown" ? Math.min(visible.length - 1, index + 1) : Math.max(0, index - 1);
  selectRequest(visible[index === -1 ? 0 : next]);
});

// Capture.
const resetRows = () => {
  clearConsole();
  clearNetwork();
  droppedConsole = 0;
  droppedNetwork = 0;
  cursor = 0;
  renderCounts();
};

const schedule = (delay) => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    void tick();
  }, delay);
};

const startCapture = async () => {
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
        action: {
          label: t("inspector.tryAgain"),
          onClick: () => {
            void startCapture();
          },
        },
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
    const batch = await call("GET", "/inspector/events", {
      query: { captureId, after: String(cursor) },
    });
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
      noticeUntil = Date.now() + 2_000;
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

// Clear and JavaScript.
const clearButton = mountButton(clearHost, {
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
    if (captureId)
      void call("POST", "/inspector/clear", { body: { captureId, scope } }).catch(() => {});
  },
});

const recall = (step) => {
  if (!history.length) return;
  historyIndex = Math.min(history.length, Math.max(0, historyIndex + step));
  expressionInput.value = history[historyIndex] ?? "";
  expressionInput.focus();
};
const previousButton = mountButton(previousHost, {
  label: t("inspector.previous"),
  size: "sm",
  variant: "ghost",
  onClick: () => recall(-1),
});
const nextButton = mountButton(nextHost, {
  label: t("inspector.next"),
  size: "sm",
  variant: "ghost",
  onClick: () => recall(1),
});

const runButton = mountButton(runHost, {
  label: t("inspector.run"),
  size: "sm",
  onClick: () => {
    void run();
  },
});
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
    appendConsole({
      kind: "result",
      text: result.text,
      isError: result.isError,
      truncated: result.truncated,
    });
    expressionInput.value = "";
  } catch (error) {
    appendConsole({
      kind: "result",
      isError: true,
      text: EVALUATION_ERRORS[error.code] ? t(EVALUATION_ERRORS[error.code]) : error.message,
    });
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
  if (captureId) void call("POST", "/inspector/stop", { body: { captureId } }).catch(() => {});
});

let mounted = false;
host.onReady((context) => {
  applyHostReady(context, document.documentElement);
  if (mounted) return;
  mounted = true;
  renderCounts();
  schedule(0);
});
