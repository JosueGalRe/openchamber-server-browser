// The Browser inspector page: the visible tab's console and network, captured
// while the page is open, and JavaScript run in that tab.
import type { HostClient } from "@openchamber/sdk";
import { mountEmpty, type EmptyProps } from "@openchamber/sdk/ui";
import type { JSX } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createSignal,
  flush,
  For,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from "solid-js";

import { t, type Key } from "../messages.ts";
import { formatDate, formatNumber, getLocale } from "../shared/i18n.ts";
import { Banner, Button, SearchField, Tabs } from "./sdk-kit.ts";
import { withLocale } from "./service.ts";

const POLL_MS = 500;
const RETRY_MS = 2_000;
const MAX_CONSOLE_ROWS = 1_000;
const MAX_NETWORK_ROWS = 500;
const MAX_EXPRESSION_CHARS = 16_000;
const LEVELS: Readonly<Record<string, Key>> = {
  debug: "inspector.debug",
  info: "inspector.info",
  log: "inspector.log",
  warning: "inspector.warning",
  error: "inspector.error",
};
const EVALUATION_ERRORS: Readonly<Record<string, Key>> = {
  EVALUATION_TIMEOUT: "inspector.evaluationTimeout",
  EVALUATION_FAILED: "inspector.evaluationFailed",
  INVALID_REQUEST: "inspector.busy",
};
const REQUEST_ERRORS: Readonly<Record<string, Key>> = {
  REQUEST_GONE: "inspector.requestGone",
  REQUEST_FAILED: "inspector.requestFailed",
};
const BODY_STATES: Readonly<Record<string, Key>> = {
  "not-requested": "inspector.bodyNotRequested",
  unavailable: "inspector.bodyUnavailable",
  unsupported: "inspector.bodyUnsupported",
};
const COLUMNS: readonly Key[] = [
  "inspector.method",
  "inspector.status",
  "inspector.url",
  "inspector.type",
  "inspector.size",
  "inspector.time",
];

type View = "console" | "network";
type ConsoleRow = {
  kind?: "message" | "command" | "result";
  level?: string;
  isError?: boolean;
  text: string;
  truncated?: boolean;
  source?: string | null;
  line?: number | null;
  timestamp?: number | null;
};
type NetworkRow = {
  id: string;
  method: string;
  url: string;
  status: number | null;
  statusText: string;
  state: "pending" | "complete" | "failed";
  resourceType: string;
  mimeType: string;
  encodedBytes: number | null;
  durationMs: number | null;
  fromCache: boolean;
  failureText?: string | null;
};
type NetworkEntry = { row: NetworkRow; elementId: string };
type Header = { name: string; value: string };
type RequestDetails = {
  requestHeaders: Header[];
  responseHeaders: Header[];
  bodyState: string;
  requestBody: string | null;
  responseBody: string | null;
  truncated: boolean;
};
type EventBatch = {
  cursor: number;
  more: boolean;
  droppedConsole: number;
  droppedNetwork: number;
  console: ConsoleRow[];
  network: NetworkRow[];
  tab: { title?: string; url?: string } | null;
};
/** Words that are said again in a new language. */
type Said = { say: () => string };
type ServiceError = Error & { code: string };
type ErrorBody = { error?: string; code?: string };

const lastSegment = (url: string): string => {
  try {
    const { pathname, host } = new URL(url);
    return pathname.split("/").filter(Boolean).at(-1) ?? host;
  } catch {
    return url;
  }
};

const formatBytes = (bytes: number | null): string => {
  if (bytes === null || !Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${formatNumber(bytes)} B`;
  const tenth = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024, tenth)} KB`;
  return `${formatNumber(bytes / (1024 * 1024), tenth)} MB`;
};

const formatTime = (timestamp: number): string =>
  formatDate(timestamp, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

const statusLabel = (row: NetworkRow): string => {
  if (row.state === "pending") return t("inspector.pending");
  if (row.state === "failed") return t("inspector.failed");
  return row.status === null ? "" : String(row.status);
};

const milliseconds = (duration: number | null): string =>
  duration !== null && Number.isFinite(duration)
    ? t("inspector.milliseconds", { ms: Math.round(duration) })
    : "";

const searchOf = (row: NetworkRow): string =>
  `${row.method} ${statusLabel(row)} ${row.url}`.toLowerCase();

const codeOf = (error: unknown): string => (error as Partial<ServiceError>)?.code ?? "";
const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** The kit's empty state, as sdk-kit.ts mounts the other controls. */
const Empty = (props: EmptyProps): JSX.Element => {
  const fragment = document.createDocumentFragment();
  const handle = mountEmpty(
    fragment as unknown as Element,
    untrack(() => ({ title: props.title, body: props.body ?? "" })),
  );
  createEffect(
    () => ({ title: props.title, body: props.body ?? "" }),
    (next) => handle.update(next),
    { defer: true },
  );
  onCleanup(() => handle.dispose());
  return fragment.firstChild;
};

const Pairs = (props: { entries: [string, string][] }): JSX.Element => (
  <dl class="pairs">
    <For each={props.entries}>
      {(pair) => (
        <>
          <dt>{pair[0]}</dt>
          <dd>{pair[1]}</dd>
        </>
      )}
    </For>
  </dl>
);

const HeaderList = (props: { title: string; headers: Header[] }): JSX.Element => (
  <>
    <h3>{props.title}</h3>
    <Show when={props.headers.length > 0} fallback={<p class="note">{t("inspector.noHeaders")}</p>}>
      <Pairs entries={props.headers.map(({ name, value }): [string, string] => [name, value])} />
    </Show>
  </>
);

export const Inspector = (props: { host: HostClient }): JSX.Element => {
  const [view, setView] = createSignal<View>("console");
  const [filter, setFilter] = createSignal("");
  const [status, setStatusSaid] = createSignal<Said>({ say: () => t("inspector.starting") });
  const [banner, setBanner] = createSignal<{ message: string } | null>(null);
  const [empty, setEmpty] = createSignal(false);
  const [consoleRows, setConsoleRows] = createSignal<ConsoleRow[]>([]);
  const [consoleCount, setConsoleCount] = createSignal(0);
  const [networkEntries, setNetworkEntries] = createSignal<NetworkEntry[]>([]);
  const [droppedConsole, setDroppedConsole] = createSignal(0);
  const [droppedNetwork, setDroppedNetwork] = createSignal(0);
  const [selectedId, setSelectedId] = createSignal<string | null>(null);
  // The headers stay while the bodies load.
  const [headers, setHeaders] = createSignal<RequestDetails | null>(null);
  const [bodies, setBodies] = createSignal<RequestDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = createSignal(false);
  const [detailsError, setDetailsError] = createSignal<string | null>(null);
  const [running, setRunning] = createSignal(false);
  const [replError, setReplError] = createSignal<Said | null>(null);

  let consoleList!: HTMLDivElement;
  let networkList!: HTMLDivElement;
  let tabsHost!: HTMLDivElement;
  let expressionInput!: HTMLTextAreaElement;

  let captureId: string | null = null;
  let cursor = 0;
  let polling = false;
  let starting = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let noticeUntil = 0;
  let detailsToken = 0;
  let rowNumber = 0;
  const history: string[] = [];
  let historyIndex = 0;

  // Errors from the service carry a code the page acts on; host failures such
  // as a stopped service carry the SDK's own code.
  const call = async <T,>(
    method: "GET" | "POST",
    path: string,
    { query, body }: { query?: Record<string, string>; body?: unknown } = {},
  ): Promise<T> => {
    const result = await props.host.serviceRequest(
      withLocale({
        method,
        path,
        ...(query ? { query } : {}),
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    );
    let value: ErrorBody | null = null;
    try {
      value = JSON.parse(result.body) as ErrorBody | null;
    } catch {}
    if (result.status === 200) return value as T;
    throw Object.assign(
      new Error(value?.error ?? t("inspector.serviceStatus", { status: result.status })),
      { code: value?.code ?? "SERVICE_ERROR" },
    );
  };

  const matches = (search: string): boolean => !filter() || search.includes(filter());
  const selectedEntry = createMemo(
    () => networkEntries().find((entry) => entry.row.id === selectedId()) ?? null,
  );

  const setStatus = (said: Said): void => {
    if (Date.now() < noticeUntil) return;
    setStatusSaid(said);
  };

  const appendConsole = (rows: ConsoleRow[]): void => {
    if (!rows.length) return;
    const pinned = consoleList.scrollHeight - consoleList.scrollTop - consoleList.clientHeight < 24;
    setConsoleRows((current) => [...current, ...rows].slice(-MAX_CONSOLE_ROWS));
    flush();
    if (pinned) consoleList.scrollTop = consoleList.scrollHeight;
  };

  const closeDetails = (): void => {
    setSelectedId(null);
    detailsToken += 1;
  };

  const upsertNetwork = (rows: NetworkRow[]): void => {
    if (!rows.length) return;
    const entries = [...networkEntries()];
    const indexes = new Map(entries.map((entry, index) => [entry.row.id, index]));
    for (const row of rows) {
      const index = indexes.get(row.id);
      if (index === undefined) {
        indexes.set(row.id, entries.length);
        entries.push({ row, elementId: `request-${rowNumber++}-${Date.now()}` });
      } else entries[index] = { ...entries[index], row } as NetworkEntry;
    }
    const kept = entries.slice(-MAX_NETWORK_ROWS);
    const selected = selectedId();
    if (selected !== null && !kept.some((entry) => entry.row.id === selected)) closeDetails();
    setNetworkEntries(kept);
  };

  const loadDetails = async (entryId: string, includeBody: boolean): Promise<void> => {
    const token = ++detailsToken;
    if (includeBody) {
      setBodies(null);
      setDetailsError(null);
      setDetailsLoading(true);
    }
    try {
      const result = await call<RequestDetails>("POST", "/inspector/request", {
        body: { captureId, entryId, includeBody },
      });
      if (token !== detailsToken || selectedId() !== entryId) return;
      setHeaders(result);
      setBodies(result);
    } catch (error) {
      if (token !== detailsToken || selectedId() !== entryId) return;
      setBodies(null);
      const code = codeOf(error);
      const known = REQUEST_ERRORS[code];
      setDetailsError(known ? t(known) : messageOf(error));
    } finally {
      if (token === detailsToken) setDetailsLoading(false);
    }
  };

  const showRequest = (entry: NetworkEntry): void => {
    setSelectedId(entry.row.id);
    setHeaders(null);
    setBodies(null);
    setDetailsError(null);
    setDetailsLoading(false);
    void loadDetails(entry.row.id, false);
    queueMicrotask(() =>
      document.getElementById(entry.elementId)?.scrollIntoView({ block: "nearest" }),
    );
  };
  const selectRequest = (entryId: string): void => {
    const entry = networkEntries().find((candidate) => candidate.row.id === entryId);
    if (entry) showRequest(entry);
  };

  // The open request's details are read again, in the new language.
  createEffect(
    () => ({ locale: getLocale(), entry: selectedEntry() }),
    (now, before) => {
      if (now.entry && before && now.locale !== before.locale) showRequest(now.entry);
    },
    { defer: true },
  );

  // The SDK rebuilds the tabs on update, which drops the keyboard focus, so the
  // tab that had it gets it back once they are drawn with a new count or language.
  createEffect(
    () => [consoleCount(), networkEntries().length, getLocale()],
    () => {
      const focused = document.activeElement;
      const id =
        focused instanceof HTMLElement && tabsHost.contains(focused) ? focused.dataset.id : null;
      if (!id) return;
      queueMicrotask(() => {
        for (const tab of tabsHost.querySelectorAll<HTMLElement>('[role="tab"]'))
          if (tab.dataset.id === id) tab.focus();
      });
    },
    { defer: true },
  );

  // Capture.
  const resetRows = (): void => {
    setConsoleRows([]);
    setConsoleCount(0);
    setNetworkEntries([]);
    closeDetails();
    setDroppedConsole(0);
    setDroppedNetwork(0);
    cursor = 0;
  };

  const schedule = (delay: number): void => {
    clearTimeout(timer);
    timer = setTimeout(() => void tick(), delay);
  };

  const startCapture = async (): Promise<void> => {
    if (starting) return;
    starting = true;
    captureId = null;
    resetRows();
    try {
      const started = await call<{ captureId: string }>("POST", "/inspector/start", { body: {} });
      captureId = started.captureId;
      setEmpty(false);
      setBanner(null);
      schedule(0);
    } catch (error) {
      const code = codeOf(error);
      const message = messageOf(error);
      if (code === "UNAVAILABLE") {
        setEmpty(true);
        setStatus({ say: () => t("inspector.noPage") });
        schedule(RETRY_MS);
      } else if (code === "CAPTURE_FAILED") {
        setStatus({ say: () => message });
        setBanner({ message });
      } else {
        setStatus({ say: () => message });
        schedule(RETRY_MS);
      }
    } finally {
      starting = false;
    }
  };

  const tick = async (): Promise<void> => {
    if (document.visibilityState !== "visible" || polling || starting) return;
    if (!captureId) {
      await startCapture();
      return;
    }
    polling = true;
    let next = POLL_MS;
    try {
      const batch = await call<EventBatch>("GET", "/inspector/events", {
        query: { captureId, after: String(cursor) },
      });
      cursor = batch.cursor;
      setDroppedConsole(batch.droppedConsole);
      setDroppedNetwork(batch.droppedNetwork);
      appendConsole(batch.console);
      setConsoleCount((count) => count + batch.console.length);
      upsertNetwork(batch.network);
      const tab = batch.tab?.title || batch.tab?.url || "";
      setStatus({ say: () => t("inspector.capturing", { tab: tab || t("inspector.visibleTab") }) });
      if (batch.more) next = 0;
    } catch (error) {
      const code = codeOf(error);
      if (code === "CAPTURE_GONE") {
        captureId = null;
        setStatusSaid({ say: () => t("inspector.capturingNewTab") });
        noticeUntil = Date.now() + 2_000;
        next = 0;
      } else if (code === "UNAVAILABLE") {
        captureId = null;
        setEmpty(true);
        setStatus({ say: () => t("inspector.noPage") });
        next = RETRY_MS;
      } else {
        const message = messageOf(error);
        setStatus({ say: () => message });
        next = RETRY_MS;
      }
    } finally {
      polling = false;
    }
    schedule(next);
  };

  const clear = (): void => {
    const scope = view();
    if (scope === "console") {
      setConsoleRows([]);
      setConsoleCount(0);
      setDroppedConsole(0);
    } else {
      setNetworkEntries([]);
      closeDetails();
      setDroppedNetwork(0);
    }
    if (captureId)
      void call("POST", "/inspector/clear", { body: { captureId, scope } }).catch(() => {});
  };

  const recall = (step: number): void => {
    if (!history.length) return;
    historyIndex = Math.min(history.length, Math.max(0, historyIndex + step));
    expressionInput.value = history[historyIndex] ?? "";
    expressionInput.focus();
  };

  const run = async (): Promise<void> => {
    const expression = expressionInput.value;
    setReplError(null);
    if (running() || !expression.trim()) return;
    if (expression.length > MAX_EXPRESSION_CHARS) {
      setReplError({ say: () => t("inspector.tooLong", { max: MAX_EXPRESSION_CHARS }) });
      return;
    }
    if (!captureId) {
      setReplError({ say: () => t("inspector.notCapturing") });
      return;
    }
    setRunning(true);
    history.push(expression);
    historyIndex = history.length;
    appendConsole([{ kind: "command", text: expression }]);
    try {
      const result = await call<{ text: string; isError: boolean; truncated: boolean }>(
        "POST",
        "/inspector/evaluate",
        { body: { captureId, expression } },
      );
      appendConsole([
        { kind: "result", text: result.text, isError: result.isError, truncated: result.truncated },
      ]);
      expressionInput.value = "";
    } catch (error) {
      const known = EVALUATION_ERRORS[codeOf(error)];
      appendConsole([{ kind: "result", isError: true, text: known ? t(known) : messageOf(error) }]);
    } finally {
      setRunning(false);
    }
  };

  const onNetworkKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      closeDetails();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Enter") return;
    event.preventDefault();
    const visible = networkEntries()
      .filter((entry) => matches(searchOf(entry.row)))
      .map((entry) => entry.row.id);
    if (!visible.length) return;
    const index = visible.indexOf(selectedId() ?? "");
    if (event.key === "Enter") {
      selectRequest(visible[Math.max(0, index)] as string);
      return;
    }
    const next =
      event.key === "ArrowDown" ? Math.min(visible.length - 1, index + 1) : Math.max(0, index - 1);
    selectRequest(visible[index === -1 ? 0 : next] as string);
  };

  const onVisible = (): void => {
    if (document.visibilityState === "visible") schedule(0);
  };
  const onHide = (): void => {
    if (captureId) void call("POST", "/inspector/stop", { body: { captureId } }).catch(() => {});
  };

  onSettled(() => {
    let started = false;
    const stopReady = props.host.onReady(() => {
      if (started) return;
      started = true;
      schedule(0);
    });
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", onHide);
    return () => {
      stopReady();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", onHide);
    };
  });

  createEffect(
    () => t("inspector.title"),
    (title) => {
      document.title = title;
    },
  );

  const omitted = () => (view() === "console" ? droppedConsole() : droppedNetwork());

  return (
    <>
      <header class="header">
        <div class="title-row">
          <h1>{t("inspector.title")}</h1>
          <p class="status" role="status" aria-live="polite">
            {status().say()}
          </p>
        </div>
        <div class="toolbar">
          <div ref={(node) => (tabsHost = node)}>
            <Tabs
              items={[
                { id: "console", label: t("inspector.console"), count: consoleCount() },
                { id: "network", label: t("inspector.network"), count: networkEntries().length },
              ]}
              activeId={view()}
              onChange={(next) => setView(next === "network" ? "network" : "console")}
            />
          </div>
          <div class="filter">
            <SearchField
              value={filter()}
              placeholder={t("inspector.filter")}
              label={t("inspector.filterLabel")}
              onChange={(value) => setFilter(value.trim().toLowerCase())}
            />
          </div>
          <div>
            <Button label={t("inspector.clear")} size="sm" variant="ghost" onClick={clear} />
          </div>
          <span class="dropped">
            {omitted() > 0 ? t("inspector.omitted", { n: omitted() }) : ""}
          </span>
        </div>
        <p class="hint">{t("inspector.hint")}</p>
      </header>
      <div class="banner">
        <Show when={banner()} keyed>
          {(shown) => (
            <Banner
              tone="error"
              title={t("inspector.captureFailed")}
              body={shown.message}
              action={{ label: t("inspector.tryAgain"), onClick: () => void startCapture() }}
            />
          )}
        </Show>
      </div>
      <main class="body">
        <div class="empty" hidden={!empty()}>
          <Empty title={t("inspector.emptyTitle")} body={t("inspector.emptyBody")} />
        </div>
        <section
          class="view console-view"
          aria-label={t("inspector.console")}
          hidden={empty() || view() !== "console"}
        >
          <div
            class="console-list"
            ref={(node) => (consoleList = node)}
            role="log"
            aria-label={t("inspector.consoleMessages")}
          >
            <For each={consoleRows()}>
              {(row) => (
                <div
                  class="console-row"
                  data-kind={row.kind ?? "message"}
                  data-level={row.isError ? "error" : (row.level ?? "log")}
                  hidden={!matches(`${row.text}\n${row.source ?? ""}`.toLowerCase())}
                >
                  <Show
                    when={(row.kind ?? "message") !== "message"}
                    fallback={
                      <span class="level">{t(LEVELS[row.level ?? "log"] ?? "inspector.log")}</span>
                    }
                  >
                    <span
                      class="level"
                      aria-label={t(
                        row.kind === "command"
                          ? "inspector.command"
                          : row.isError
                            ? "inspector.errorResult"
                            : "inspector.result",
                      )}
                    >
                      {row.kind === "command" ? "›" : "‹"}
                    </span>
                  </Show>
                  <pre class="text mono">{row.text}</pre>
                  <span class="meta">
                    <Show when={row.truncated}>
                      <span class="tag">{t("inspector.truncated")}</span>
                    </Show>
                    <Show when={row.source}>
                      <span title={row.source ?? ""}>
                        {`${lastSegment(row.source ?? "")}${Number.isInteger(row.line) ? `:${(row.line ?? 0) + 1}` : ""}`}
                      </span>
                    </Show>
                    <Show when={row.timestamp}>
                      <span>{formatTime(row.timestamp ?? 0)}</span>
                    </Show>
                  </span>
                </div>
              )}
            </For>
          </div>
          <form class="repl">
            <textarea
              class="mono"
              ref={(node) => (expressionInput = node)}
              rows="2"
              spellcheck="false"
              placeholder={t("inspector.runPlaceholder")}
              aria-label={t("inspector.runLabel")}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  void run();
                }
              }}
            />
            <p class="repl-error" role="alert" textContent={replError()?.say() ?? ""} />
            <div class="repl-actions">
              <div>
                <Button
                  label={t("inspector.previous")}
                  size="sm"
                  variant="ghost"
                  onClick={() => recall(-1)}
                />
              </div>
              <div>
                <Button
                  label={t("inspector.next")}
                  size="sm"
                  variant="ghost"
                  onClick={() => recall(1)}
                />
              </div>
              <div>
                <Button
                  label={t(running() ? "inspector.running" : "inspector.run")}
                  size="sm"
                  loading={running()}
                  onClick={() => void run()}
                />
              </div>
              <p class="hint">{t("inspector.runHint")}</p>
            </div>
          </form>
        </section>
        <section
          class="view network-view"
          aria-label={t("inspector.network")}
          hidden={empty() || view() !== "network"}
        >
          <div class={["network-layout", { "with-details": selectedId() !== null }]}>
            <div
              class="network-list"
              ref={(node) => (networkList = node)}
              tabindex="0"
              role="listbox"
              aria-label={t("inspector.requests")}
              aria-activedescendant={selectedEntry()?.elementId}
              onKeyDown={onNetworkKey}
            >
              <div class="network-head" aria-hidden="true">
                <For each={COLUMNS}>{(label) => <span>{t(label)}</span>}</For>
              </div>
              <For each={networkEntries()} keyed={(entry) => entry.row.id}>
                {(entry) => (
                  <div
                    class="network-row"
                    id={entry().elementId}
                    role="option"
                    aria-selected={selectedId() === entry().row.id ? "true" : "false"}
                    data-state={entry().row.state}
                    aria-label={`${entry().row.method} ${entry().row.url} ${statusLabel(entry().row)}`}
                    hidden={!matches(searchOf(entry().row))}
                    onClick={() => selectRequest(entry().row.id)}
                  >
                    <span class="mono">{entry().row.method}</span>
                    <span
                      class="status"
                      title={entry().row.failureText ?? entry().row.statusText ?? ""}
                    >
                      {statusLabel(entry().row)}
                    </span>
                    <span class="mono" title={entry().row.url}>
                      {entry().row.url}
                    </span>
                    <span>
                      {entry().row.fromCache
                        ? t("inspector.cached", { type: entry().row.resourceType })
                        : entry().row.resourceType}
                    </span>
                    <span class="numeric">{formatBytes(entry().row.encodedBytes)}</span>
                    <span class="numeric">{milliseconds(entry().row.durationMs)}</span>
                  </div>
                )}
              </For>
            </div>
            <aside
              class="details"
              hidden={selectedId() === null}
              aria-label={t("inspector.details")}
            >
              <div class="details-head">
                <h2 class="mono">{selectedEntry()?.row.url}</h2>
                <button
                  type="button"
                  class="icon-button"
                  title={t("inspector.closeDetails")}
                  aria-label={t("inspector.closeDetails")}
                  onClick={() => {
                    closeDetails();
                    networkList.focus();
                  }}
                >
                  ✕
                </button>
              </div>
              <section>
                <Show when={selectedEntry()}>
                  {(entry) => (
                    <>
                      <h3>{t("inspector.general")}</h3>
                      <Pairs
                        entries={[
                          [t("inspector.method"), entry().row.method],
                          [t("inspector.url"), entry().row.url],
                          [
                            t("inspector.status"),
                            entry().row.status === null
                              ? statusLabel(entry().row)
                              : `${entry().row.status} ${entry().row.statusText}`.trim(),
                          ],
                          [
                            t("inspector.type"),
                            entry().row.resourceType || t("inspector.unavailable"),
                          ],
                          [
                            t("inspector.contentType"),
                            entry().row.mimeType || t("inspector.unavailable"),
                          ],
                          [
                            t("inspector.state"),
                            t(
                              entry().row.state === "complete"
                                ? "inspector.complete"
                                : entry().row.state === "failed"
                                  ? "inspector.failed"
                                  : "inspector.pending",
                            ),
                          ],
                          [
                            t("inspector.duration"),
                            milliseconds(entry().row.durationMs) || t("inspector.unavailable"),
                          ],
                          [
                            t("inspector.transferred"),
                            formatBytes(entry().row.encodedBytes) || t("inspector.unavailable"),
                          ],
                          [
                            t("inspector.fromCache"),
                            t(entry().row.fromCache ? "common.yes" : "common.no"),
                          ],
                          ...(entry().row.failureText
                            ? [
                                [t("inspector.failure"), entry().row.failureText ?? ""] as [
                                  string,
                                  string,
                                ],
                              ]
                            : []),
                        ]}
                      />
                    </>
                  )}
                </Show>
              </section>
              <section>
                <Show when={headers()}>
                  {(loaded) => (
                    <HeaderList
                      title={t("inspector.requestHeaders")}
                      headers={loaded().requestHeaders}
                    />
                  )}
                </Show>
              </section>
              <section>
                <Show when={headers()}>
                  {(loaded) => (
                    <HeaderList
                      title={t("inspector.responseHeaders")}
                      headers={loaded().responseHeaders}
                    />
                  )}
                </Show>
              </section>
              <section>
                <h3>{t("inspector.bodies")}</h3>
                <div>
                  <Button
                    label={t("inspector.loadBodies")}
                    size="sm"
                    variant="outline"
                    loading={detailsLoading()}
                    disabled={detailsLoading() || bodies()?.bodyState === "available"}
                    onClick={() => {
                      const entryId = selectedId();
                      if (entryId) void loadDetails(entryId, true);
                    }}
                  />
                </div>
                <Show when={bodies()}>
                  {(loaded) => (
                    <Show
                      when={loaded().bodyState === "available"}
                      fallback={
                        <p class="note">
                          {BODY_STATES[loaded().bodyState]
                            ? t(BODY_STATES[loaded().bodyState] as Key)
                            : ""}
                        </p>
                      }
                    >
                      <For
                        each={
                          [
                            ["inspector.requestBody", loaded().requestBody],
                            ["inspector.responseBody", loaded().responseBody],
                          ] as const
                        }
                      >
                        {([label, text]) => (
                          <>
                            <h3>{t(label)}</h3>
                            {text === null ? (
                              <p class="note">{t("inspector.noBody")}</p>
                            ) : (
                              <pre class="body-text mono">{text}</pre>
                            )}
                          </>
                        )}
                      </For>
                      <Show when={loaded().truncated}>
                        <p class="note">{t("inspector.previewTruncated")}</p>
                      </Show>
                    </Show>
                  )}
                </Show>
                <Show when={detailsError()}>{(error) => <p class="note">{error()}</p>}</Show>
              </section>
            </aside>
          </div>
        </section>
      </main>
    </>
  );
};
