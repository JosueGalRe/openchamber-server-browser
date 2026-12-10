// The dock above the shared browser's picture: the chat's browsers and pages,
// navigation, the viewport, page problems, page dialogs, and typing on a touch
// screen. It polls the service's state and sends the viewer's commands.
import type { HostClient, SessionSnapshot } from "@openchamber/sdk";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, flush, For, onSettled, Show } from "solid-js";

import { t, type Key } from "../messages.ts";
import { formatNumber, getLocale } from "../shared/i18n.ts";
import {
  BackIcon,
  CheckIcon,
  CloseIcon,
  DevToolsIcon,
  ForwardIcon,
  KeyboardIcon,
  MobileIcon,
  PlusIcon,
  ReloadIcon,
  RotateIcon,
  SelectMenusIcon,
  StopIcon,
} from "./icons.tsx";
import { errorFromBody, withLocale } from "./service.ts";

type PageTab = { id: string; url: string; title: string; isLoading: boolean; active: boolean };
type Viewport = {
  mode: "auto" | "fixed";
  width: number;
  height: number;
  mobile: boolean;
  source?: string;
};
type PageDialog = { type: string; message: string; defaultPrompt: string };
type Scope = {
  id: string;
  directory: string;
  sessionId: string;
  url: string;
  title: string;
  isLoading: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  nativeSelectCompatibility: boolean;
  nativeSelectCompatibilityError: string;
  devtools: boolean;
  tabs: PageTab[];
  viewport: Viewport | null;
  problems?: { errors: number; warnings: number };
  dialog: PageDialog | null;
};
type ConsoleEntry = { level: string; message: string; source: string };
type BrowserState = {
  controller: "none" | "user" | "agent";
  viewerInControl: boolean;
  selectedScopeId: string | null;
  generation: number;
  notice: { directory: string; sessionId: string; message: string } | null;
  copy: { id: string; text: string | null } | null;
  scopes: Scope[];
  consoleProblems?: ConsoleEntry[];
};
type ViewerTheme = Record<string, string>;

const VIEWPORT_PRESETS = {
  mobile: { label: "viewport.mobile", width: 390, height: 844, mobile: true },
  tablet: { label: "viewport.tablet", width: 768, height: 1024, mobile: false },
  desktop: { label: "viewport.desktop", width: 1440, height: 900, mobile: false },
} as const satisfies Record<string, { label: Key; width: number; height: number; mobile: boolean }>;
type Preset = keyof typeof VIEWPORT_PRESETS;
const PRESETS = Object.keys(VIEWPORT_PRESETS) as Preset[];
const isPreset = (value: string): value is Preset => Object.hasOwn(VIEWPORT_PRESETS, value);

const MAX_SIZE = 3840;
// The console under the address bar grows the dock by this much; the Browser
// inspector page keeps the full console and network.
const CONSOLE_HEIGHT = 132;

// Polling brings the same state every second: nothing redraws unless it changed.
const sameJson = <T,>(left: T, right: T): boolean => JSON.stringify(left) === JSON.stringify(right);

const parseState = (body: string): BrowserState => {
  const value = JSON.parse(body) as BrowserState | null;
  if (!value || typeof value !== "object" || !Array.isArray(value.scopes))
    throw new Error("Invalid browser state");
  if (!Number.isInteger(value.generation) || value.generation < 0)
    throw new Error("Invalid browser generation");
  return value;
};

// Sizes in pixels, as DevTools writes them: no thousands separator.
const pixels = (value: number): string => formatNumber(value, { useGrouping: false });

const scopeLabel = (scope: { directory?: string; sessionId?: string }): string => {
  const parts = (scope.directory ?? "").split(/[\\/]/).filter(Boolean);
  const directory = parts.at(-1) ?? t("dock.project");
  const session = scope.sessionId ?? "unknown";
  return `${directory} · ${session.length > 12 ? `${session.slice(0, 12)}…` : session}`;
};

const pageLabel = (tab: PageTab): string => {
  if (tab.title) return tab.title;
  if (tab.url === "about:blank") return t("dock.newTab");
  try {
    return new URL(tab.url).host || tab.url;
  } catch {
    return tab.url;
  }
};

const viewportChoice = (viewport: Viewport | null): "auto" | Preset | "custom" => {
  if (!viewport || viewport.mode === "auto") return "auto";
  const preset = PRESETS.find(
    (id) =>
      VIEWPORT_PRESETS[id].width === viewport.width &&
      VIEWPORT_PRESETS[id].height === viewport.height,
  );
  return preset ?? "custom";
};

const sizeTitle = (): string => t("viewport.pixels", { max: MAX_SIZE });

const NO_MODIFIERS = Object.freeze({ alt: false, ctrl: false, meta: false, shift: false });
const keyPress = (key: string) =>
  (["down", "up"] as const).map((action) => ({
    type: "key",
    action,
    key,
    code: key,
    modifiers: NO_MODIFIERS,
  }));
type TypingEvent = ReturnType<typeof keyPress>[number] | { type: "text"; text: string };

export const Dock = (props: { host: HostClient; root: HTMLElement }): JSX.Element => {
  const [state, setState] = createSignal<BrowserState | null>(null, { equals: sameJson });
  const [pending, setPending] = createSignal(false);
  const [commandError, setCommandError] = createSignal<string | null>(null);
  const [serviceError, setServiceError] = createSignal<string | null>(null);
  const [addressDirty, setAddressDirty] = createSignal(false);
  const [consoleOpen, setConsoleOpen] = createSignal(false);
  const [consoleEntries, setConsoleEntries] = createSignal<ConsoleEntry[] | null>(null, {
    equals: sameJson,
  });
  const [customOpen, setCustomOpen] = createSignal(false);
  // A pick in flight keeps showing until the service answers with it.
  const [pickedScope, setPickedScope] = createSignal<string | null>(null);
  // The chat open in this window: the dock can open its browser before any agent
  // action and follows it when the user switches chats.
  const [chatDirectory, setChatDirectory] = createSignal<string | null>(null);
  const [chatSession, setChatSession] = createSignal<SessionSnapshot | null>(null);
  const [typingOpen, setTypingOpen] = createSignal(false);

  let tabStripRow!: HTMLDivElement;
  let navigationRow!: HTMLDivElement;
  let dialogRow!: HTMLDivElement;
  let consoleList!: HTMLOListElement;
  let address!: HTMLInputElement;
  let scopeSelect!: HTMLSelectElement;
  let viewportSelect!: HTMLSelectElement;
  let customSize!: HTMLFormElement;
  let widthInput!: HTMLInputElement;
  let heightInput!: HTMLInputElement;
  let dialogInput!: HTMLInputElement;
  let typingField!: HTMLTextAreaElement;

  let followPending = true;
  let refreshPending = false;
  let requestedHeight: number | null = null;
  let viewerTheme: ViewerTheme | null = null;
  let reportedViewer: string | null = null;
  let lastCopyId: string | null = null;

  const scopes = (): Scope[] => state()?.scopes ?? [];
  const selected = createMemo(
    () => scopes().find((scope) => scope.id === state()?.selectedScopeId) ?? null,
  );
  // The toolbar acts while nobody holds the page, or for the viewer that does.
  const usable = (): boolean => state()?.controller === "none" || state()?.viewerInControl === true;
  const disabled = (): boolean => pending() || !selected() || !usable();
  const currentChat = () => {
    const directory = chatDirectory();
    const session = chatSession();
    return directory && session?.id
      ? { directory, sessionId: session.id, title: session.title || session.id }
      : null;
  };
  const scopeForChat = (chat: ReturnType<typeof currentChat>): Scope | null =>
    chat
      ? (scopes().find(
          (scope) => scope.directory === chat.directory && scope.sessionId === chat.sessionId,
        ) ?? null)
      : null;
  const viewport = (): Viewport | null => selected()?.viewport ?? null;
  const dialog = createMemo(() => selected()?.dialog ?? null, { equals: sameJson });
  const inControl = (): boolean => state()?.viewerInControl === true && Boolean(selected());

  const status = createMemo(() => {
    const current = state();
    const scope = selected();
    const notice = current?.notice
      ? `${scopeLabel(current.notice)}: ${current.notice.message}`
      : null;
    const error =
      commandError() || serviceError() || notice || scope?.nativeSelectCompatibilityError || null;
    if (error) return { state: "error", message: error, title: error, quiet: false };
    if (!scope || !current)
      return {
        state: "waiting",
        message: t(currentChat() ? "status.waitingForChat" : "status.waiting"),
        title: t("status.waitingTitle"),
        quiet: false,
      };
    // The host's bar under the dock already says who holds control. Only the dot
    // goes, so the live region stays in place to announce errors.
    if (current.controller === "user")
      return {
        state: "user",
        message: "",
        title: t(current.viewerInControl ? "status.youControl" : "status.otherControls"),
        quiet: usable(),
      };
    if (!usable()) return { state: "agent", message: "", title: t("status.agent"), quiet: false };
    return { state: "ready", message: "", title: t("status.ready"), quiet: true };
  });

  const problems = () => selected()?.problems ?? { errors: 0, warnings: 0 };
  const problemsLabel = () =>
    `${t("dock.problems", problems())} ${t(consoleOpen() ? "dock.problemsHide" : "dock.problemsShow")}`;

  // Not bound as values, which a redraw would write over what the user typed
  // or picked: each is set when what it shows changes, or a command settles.
  createEffect(
    () => ({ dirty: addressDirty(), url: selected()?.url ?? "" }),
    ({ dirty, url }) => {
      if (!dirty) address.value = url === "about:blank" ? "" : url;
    },
  );
  createEffect(
    () => (pending() && pickedScope() !== null ? pickedScope() : (selected()?.id ?? "")),
    (value) => {
      if (value !== null) scopeSelect.value = value;
    },
  );
  createEffect(
    () => {
      if (customOpen()) return null;
      const choice = viewportChoice(viewport());
      return { value: choice === "custom" ? "current" : choice, settled: pending() };
    },
    (shown) => {
      if (shown) viewportSelect.value = shown.value;
    },
  );
  createEffect(
    () => dialog(),
    (shown) => {
      if (shown) dialogInput.value = shown.defaultPrompt;
    },
  );
  // Typing goes where the page's focus is, so it waits for the tap on the page
  // that focuses a field and takes control; handing control back ends it.
  createEffect(
    () => inControl(),
    (control) => {
      if (!control && document.activeElement === typingField) typingField.blur();
    },
  );

  // The dock asks for the height its rows take, which grows when a narrow panel
  // wraps them or a touch screen makes them taller, plus the open console.
  const syncHeight = (): void => {
    // A hidden frame has no layout to measure.
    if (!props.root.clientWidth) return;
    const rows = dialogRow.hidden ? navigationRow : dialogRow;
    const height =
      Math.ceil(rows.getBoundingClientRect().bottom) +
      (props.root.classList.contains("console-open") ? CONSOLE_HEIGHT : 0);
    if (height === requestedHeight) return;
    requestedHeight = height;
    void props.host.setHeight(height).catch(() => {
      requestedHeight = null;
    });
  };
  createEffect(
    () => consoleOpen(),
    (open) => {
      props.root.classList.toggle("console-open", open);
      syncHeight();
    },
  );

  const request = async (path: string, payload: object): Promise<boolean> => {
    setPending(true);
    setCommandError(null);
    try {
      const result = await props.host.serviceRequest(
        withLocale({ method: "POST", path, body: JSON.stringify(payload) }),
      );
      if (result.status < 200 || result.status >= 300) {
        throw new Error(
          errorFromBody(result.body) ?? t("dock.serviceStatus", { status: result.status }),
        );
      }
      setState(parseState(result.body));
      return true;
    } catch (error) {
      setCommandError(error instanceof Error ? error.message : t("dock.commandFailed"));
      return false;
    } finally {
      setPending(false);
      flush();
    }
  };

  const send = (path: string, payload: object = {}): Promise<boolean> => {
    const current = state();
    if (!current) return Promise.resolve(false);
    return request(path, { ...payload, generation: current.generation });
  };
  // A command that moves the page: once it lands, the address shows the page again.
  const command = (path: string, payload: object = {}): void => {
    void send(path, payload).then((succeeded) => {
      if (succeeded) setAddressDirty(false);
    });
  };

  // The service draws its page menu with these and sizes pages from the ratio.
  const syncViewer = (): void => {
    const payload = JSON.stringify({
      devicePixelRatio: window.devicePixelRatio || 1,
      ...(viewerTheme ? { theme: viewerTheme } : {}),
    });
    // The page menu speaks the viewer's language, which goes in the query.
    const reported = `${getLocale()} ${payload}`;
    if (reported === reportedViewer) return;
    reportedViewer = reported;
    void props.host
      .serviceRequest(withLocale({ method: "POST", path: "/browser/viewer", body: payload }))
      .then(
        (result) => {
          if (result.status !== 200) reportedViewer = null;
        },
        () => {
          reportedViewer = null;
        },
      );
  };
  // A new ratio (another display, or zoom) goes out right away, ahead of the
  // host's debounced panel measurement that the service converts with it.
  const watchPixelRatio = (): void => {
    window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener(
      "change",
      () => {
        syncViewer();
        watchPixelRatio();
      },
      { once: true },
    );
  };

  // The host writes the clipboard where it can, which needs its window focused;
  // otherwise a toast offers its own Copy button.
  const offerCopy = (copy: BrowserState["copy"]): void => {
    if (!copy || copy.id === lastCopyId) return;
    lastCopyId = copy.id;
    if (copy.text === null) {
      void props.host.toast({ kind: "error", message: t("dock.copyTooLong") }).catch(() => {});
      return;
    }
    if (!copy.text) {
      void props.host.toast({ kind: "info", message: t("dock.copySelectFirst") }).catch(() => {});
      return;
    }
    const text = copy.text;
    void props.host
      .writeClipboard(text)
      .catch(() => props.host.toast({ kind: "info", message: t("dock.copyReady"), copy: { text } }))
      .catch(() => {});
  };

  // Keeps trying while the chat has no browser yet, so the first agent action in
  // the open chat brings its browser into view.
  const followChat = (): void => {
    const current = state();
    if (!followPending || !current || pending()) return;
    const scope = scopeForChat(currentChat());
    if (!scope) return;
    if (scope.id === current.selectedScopeId) {
      followPending = false;
      return;
    }
    if (!usable()) return;
    followPending = false;
    command("/browser/select", { scopeId: scope.id });
  };

  const refresh = async (): Promise<void> => {
    if (refreshPending || pending()) return;
    refreshPending = true;
    try {
      const open = consoleOpen();
      const result = await props.host.serviceRequest(
        withLocale({
          method: "GET",
          path: "/browser/state",
          ...(open ? { query: { problems: "1" } } : {}),
        }),
      );
      if (result.status === 200) {
        const next = parseState(result.body);
        // Stay on the newest entry unless the reader scrolled up.
        const atEnd =
          consoleList.scrollTop + consoleList.clientHeight >= consoleList.scrollHeight - 4;
        setState(next);
        // Command answers carry no list, so the console keeps the last one it got.
        if (open && Array.isArray(next.consoleProblems)) setConsoleEntries(next.consoleProblems);
        setServiceError(null);
        flush();
        if (atEnd) consoleList.scrollTop = consoleList.scrollHeight;
        syncViewer();
        offerCopy(next.copy);
        followChat();
      }
    } catch (error) {
      setServiceError(error instanceof Error ? error.message : t("dock.serviceUnavailable"));
    } finally {
      refreshPending = false;
    }
  };

  const toggleConsole = (): void => {
    setConsoleOpen((open) => !open);
    setConsoleEntries(null);
    flush();
    void refresh();
  };

  const answerDialog = (accept: boolean): void => {
    const shown = dialog();
    if (!shown) return;
    void send("/browser/dialog", {
      accept,
      ...(accept && shown.type === "prompt" ? { text: dialogInput.value } : {}),
    });
  };

  const setViewport = (next: object): void => {
    void send("/browser/viewport", next);
  };

  const closeCustomSize = (): void => {
    setCustomOpen(false);
  };

  // The host frames the dock without allow-forms, so this form never fires
  // submit; Enter in a size field and the apply button call this instead.
  const applyCustomSize = (): void => {
    const current = viewport();
    for (const input of [widthInput, heightInput])
      input.setCustomValidity(Number(input.value) > MAX_SIZE ? input.title : "");
    if (!current || !customSize.reportValidity()) return;
    setCustomOpen(false);
    setViewport({
      mode: "fixed",
      width: Number(widthInput.value),
      height: Number(heightInput.value),
      mobile: current.mobile,
    });
  };

  const pickViewport = (value: string): void => {
    const current = viewport();
    if (!current) return;
    if (value === "custom") {
      widthInput.value = String(current.width);
      heightInput.value = String(current.height);
      setCustomOpen(true);
      flush();
      widthInput.focus();
      widthInput.select();
      return;
    }
    if (!isPreset(value)) {
      setViewport({ mode: "auto", mobile: current.mobile });
      return;
    }
    const { width, height, mobile } = VIEWPORT_PRESETS[value];
    setViewport({ mode: "fixed", width, height, mobile });
  };

  // One request at a time, so the page gets the text in the order it was typed.
  let typing = Promise.resolve();
  const sendTyping = (events: TypingEvent[]): void => {
    if (!events.length) return;
    typing = typing
      .then(async () => {
        const current = state();
        if (!current) return;
        const result = await props.host.serviceRequest(
          withLocale({
            method: "POST",
            path: "/browser/type",
            body: JSON.stringify({ events, generation: current.generation }),
          }),
        );
        if (result.status !== 204)
          throw new Error(
            errorFromBody(result.body) ?? t("dock.serviceStatus", { status: result.status }),
          );
      })
      .catch((error: unknown) => {
        setCommandError(error instanceof Error ? error.message : t("dock.typingFailed"));
      });
  };

  // The page gets the change from what was typed before: a Backspace for each
  // character the keyboard took back (autocorrect replaces whole words), then
  // the new text, with Enter for each line break.
  let typed = "";
  const onTypingInput = (): void => {
    const next = typingField.value;
    let common = 0;
    while (common < typed.length && common < next.length && typed[common] === next[common])
      common += 1;
    const events: TypingEvent[] = [];
    for (let index = typed.length; index > common; index -= 1)
      events.push(...keyPress("Backspace"));
    next
      .slice(common)
      .split("\n")
      .forEach((line, index) => {
        if (index > 0) events.push(...keyPress("Enter"));
        if (line) events.push({ type: "text", text: line });
      });
    // A line break starts over, so the field never grows without bound.
    typed = next.includes("\n") ? "" : next;
    if (!typed) typingField.value = "";
    sendTyping(events);
  };

  // As in a browser's address bar, the click or tap that focuses it selects the
  // whole address, so typing replaces it; a phone has no quick way to clear it.
  let selectAddressOnClick = false;

  onSettled(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    let rows: ResizeObserver | undefined;
    watchPixelRatio();
    let heardDirectory: string | null = null;
    let heardSession: string | undefined;
    const stopDirectory = props.host.onDirectory((directory) => {
      if (directory === heardDirectory) return;
      heardDirectory = directory;
      setChatDirectory(directory);
      followPending = true;
    });
    const stopSession = props.host.onSession((session) => {
      if (session?.id !== heardSession) followPending = true;
      heardSession = session?.id;
      setChatSession(session);
    });
    const stopReady = props.host.onReady((context) => {
      const { tokens } = context.theme;
      viewerTheme = {
        mode: context.theme.mode,
        elevated: tokens.elevated,
        elevatedForeground: tokens.elevatedForeground,
        border: tokens.border,
        hover: tokens.hover,
        muted: tokens.muted,
        font: tokens.font,
        radius: tokens.radius,
      };
      if (timer !== undefined) return;
      // Its first call also sizes a reloaded dock, which starts closed whatever
      // height the host kept for it.
      rows = new ResizeObserver(syncHeight);
      rows.observe(tabStripRow);
      rows.observe(navigationRow);
      rows.observe(dialogRow);
      void refresh();
      timer = setInterval(() => void refresh(), 1_000);
    });
    return () => {
      stopReady();
      stopSession();
      stopDirectory();
      clearInterval(timer);
      rows?.disconnect();
    };
  });

  const errorsText = () => {
    const { errors, warnings } = problems();
    return errors || !warnings ? `✕ ${formatNumber(errors)}` : "";
  };
  const warningsText = () => {
    const { warnings } = problems();
    return warnings ? `⚠ ${formatNumber(warnings)}` : "";
  };
  const reloadLabel = () => t(selected()?.isLoading ? "nav.stop" : "nav.reload");
  const selectMenusLabel = () =>
    t(selected()?.nativeSelectCompatibility ? "dock.selectMenusOn" : "dock.selectMenusOff");
  const devtoolsLabel = () => t(selected()?.devtools ? "dock.devtoolsOpen" : "dock.devtoolsClosed");
  const keyboardLabel = () =>
    t(
      typingOpen()
        ? "dock.keyboardHide"
        : inControl()
          ? "dock.keyboardType"
          : "dock.keyboardTakeControl",
    );
  const scopeTitle = () => {
    const scope = selected();
    if (!scope) return "";
    const page = scope.title || (scope.url === "about:blank" ? "" : scope.url);
    return `${page ? `${page} — ` : ""}${scope.directory} · ${scope.sessionId}`;
  };

  return (
    <>
      <div class="row tab-strip" ref={(node) => (tabStripRow = node)}>
        {/* A native select: its popup is drawn by the browser, so the short dock does not clip it. */}
        <select
          class="scope-select"
          ref={(node) => (scopeSelect = node)}
          aria-label={t("dock.session")}
          // One browser needs no picker; the chat it belongs to is the one in view.
          hidden={scopes().length < 2}
          disabled={pending() || !usable()}
          title={scopeTitle()}
          onChange={(event) => {
            const current = state();
            if (!current || pending() || !usable()) return;
            setPickedScope(event.currentTarget.value);
            command("/browser/select", { scopeId: event.currentTarget.value });
          }}
        >
          <For each={scopes()} keyed={(scope) => scope.id}>
            {(scope) => <option value={scope().id}>{scopeLabel(scope())}</option>}
          </For>
        </select>
        <span class="divider" aria-hidden="true" />
        <div
          class="page-tabs"
          role="tablist"
          aria-label={t("dock.pages")}
          onKeyDown={(event) => {
            const target = event.target as HTMLElement;
            if (
              (event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
              !target.matches(".page-tab-select")
            )
              return;
            const buttons = [
              ...event.currentTarget.querySelectorAll<HTMLElement>(".page-tab-select"),
            ];
            const step = event.key === "ArrowRight" ? 1 : -1;
            event.preventDefault();
            buttons[(buttons.indexOf(target) + step + buttons.length) % buttons.length]?.focus();
          }}
        >
          <For each={selected()?.tabs ?? []} keyed={(tab) => tab.id}>
            {(tab) => (
              <div class="page-tab" data-active={String(tab().active)}>
                <button
                  type="button"
                  class="page-tab-select"
                  role="tab"
                  aria-selected={tab().active ? "true" : "false"}
                  tabindex={tab().active ? 0 : -1}
                  data-id={tab().id}
                  disabled={disabled()}
                  title={
                    tab().url === "about:blank"
                      ? pageLabel(tab())
                      : `${pageLabel(tab())}\n${tab().url}`
                  }
                  onClick={() => {
                    if (!tab().active) command("/browser/tabs/select", { tabId: tab().id });
                  }}
                >
                  <span>{pageLabel(tab())}</span>
                </button>
                <button
                  type="button"
                  class="page-tab-close"
                  tabindex={tab().active ? 0 : -1}
                  data-id={tab().id}
                  disabled={disabled()}
                  title={t("dock.closeTab", { page: pageLabel(tab()) })}
                  aria-label={t("dock.closeTab", { page: pageLabel(tab()) })}
                  onClick={() => command("/browser/tabs/close", { tabId: tab().id })}
                >
                  <CloseIcon />
                </button>
              </div>
            )}
          </For>
        </div>
        <button
          type="button"
          class="new-tab"
          title={t("dock.newTab")}
          aria-label={t("dock.newTab")}
          hidden={!selected()}
          disabled={disabled()}
          onClick={() => command("/browser/tabs/new")}
        >
          <PlusIcon />
        </button>
        <span
          class="status"
          role="status"
          aria-live="polite"
          data-state={status().state}
          data-message={status().message ? "true" : "false"}
          data-quiet={String(status().quiet)}
          title={status().title}
          aria-label={status().title}
          textContent={status().message}
        />
        <button
          type="button"
          class="chat-button"
          hidden={!currentChat() || Boolean(scopeForChat(currentChat()))}
          disabled={pending() || !usable()}
          title={
            currentChat()
              ? t("dock.openForChatTitle", { chat: currentChat()?.title ?? "" })
              : undefined
          }
          onClick={() => {
            const chat = currentChat();
            if (chat)
              command("/browser/scope", { directory: chat.directory, sessionId: chat.sessionId });
          }}
        >
          {t("dock.openForChat")}
        </button>
      </div>
      <div class="row navigation-row" ref={(node) => (navigationRow = node)}>
        <button
          type="button"
          class="toolbar-button"
          title={t("nav.back")}
          aria-label={t("nav.back")}
          disabled={disabled() || !selected()?.canGoBack}
          onClick={() => command("/browser/back")}
        >
          <BackIcon />
        </button>
        <button
          type="button"
          class="toolbar-button"
          title={t("nav.forward")}
          aria-label={t("nav.forward")}
          disabled={disabled() || !selected()?.canGoForward}
          onClick={() => command("/browser/forward")}
        >
          <ForwardIcon />
        </button>
        <button
          type="button"
          class="toolbar-button"
          title={reloadLabel()}
          aria-label={reloadLabel()}
          disabled={disabled()}
          onClick={() => command(selected()?.isLoading ? "/browser/stop" : "/browser/reload")}
        >
          <Show when={selected()?.isLoading} fallback={<ReloadIcon />}>
            <StopIcon />
          </Show>
        </button>
        <div class="omnibox" hidden={customOpen()}>
          {/* A text field with the URL keyboard: Android's Chrome ignores enterkeyhint on
              type="url" and offers Next, which moves focus on instead of sending Enter. */}
          <input
            ref={(node) => (address = node)}
            type="text"
            inputmode="url"
            enterkeyhint="go"
            autocapitalize="off"
            placeholder="https://example.com"
            autocomplete="off"
            spellcheck="false"
            aria-label={t("dock.address")}
            disabled={disabled()}
            onInput={() => setAddressDirty(true)}
            onPointerDown={() => {
              selectAddressOnClick = document.activeElement !== address;
            }}
            onClick={() => {
              if (selectAddressOnClick) address.select();
              selectAddressOnClick = false;
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                const url = address.value.trim();
                if (url) command("/browser/navigate", { url });
                return;
              }
              if (event.key === "Escape") setAddressDirty(false);
            }}
          />
          <button
            type="button"
            class="problems"
            hidden={problems().errors + problems().warnings === 0 && !consoleOpen()}
            aria-controls="console"
            aria-expanded={consoleOpen() ? "true" : "false"}
            title={problemsLabel()}
            aria-label={problemsLabel()}
            onClick={toggleConsole}
          >
            <span class="problem-errors" textContent={errorsText()} />
            <span class="problem-warnings" textContent={warningsText()} />
          </button>
        </div>
        <form
          class="custom-size"
          ref={(node) => (customSize = node)}
          hidden={!customOpen()}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              closeCustomSize();
            } else if (
              event.key === "Enter" &&
              (event.target === widthInput || event.target === heightInput)
            ) {
              event.preventDefault();
              applyCustomSize();
            }
          }}
        >
          {/* Text with the number keyboard, for the same reason as the address: Android's
              Chrome ignores enterkeyhint on type="number". Width's Next moves to height. */}
          <input
            ref={(node) => (widthInput = node)}
            type="text"
            inputmode="numeric"
            pattern="[1-9][0-9]*"
            required
            title={sizeTitle()}
            aria-label={t("viewport.width")}
          />
          <span aria-hidden="true">×</span>
          <input
            ref={(node) => (heightInput = node)}
            type="text"
            inputmode="numeric"
            pattern="[1-9][0-9]*"
            required
            enterkeyhint="done"
            title={sizeTitle()}
            aria-label={t("viewport.height")}
          />
          <button
            type="button"
            class="toolbar-button"
            title={t("viewport.apply")}
            aria-label={t("viewport.apply")}
            onClick={applyCustomSize}
          >
            <CheckIcon />
          </button>
          <button
            type="button"
            class="toolbar-button"
            title={t("common.cancel")}
            aria-label={t("common.cancel")}
            onClick={closeCustomSize}
          >
            <StopIcon />
          </button>
        </form>
        <span class="divider" aria-hidden="true" />
        <div class="viewport-group" role="group" aria-label={t("viewport.group")}>
          <button
            type="button"
            class="toolbar-button mobile-toggle"
            title={t("viewport.emulateMobile")}
            aria-label={t("viewport.emulateMobile")}
            aria-pressed={viewport()?.mobile ? "true" : "false"}
            disabled={disabled() || !viewport()}
            onClick={() => {
              const current = viewport();
              if (!current) return;
              setViewport(
                current.mode === "fixed"
                  ? {
                      mode: "fixed",
                      width: current.width,
                      height: current.height,
                      mobile: !current.mobile,
                    }
                  : { mode: "auto", mobile: !current.mobile },
              );
            }}
          >
            <MobileIcon />
          </button>
          {/* A native select: its popup is drawn by the browser, so the short dock does not clip it. */}
          <select
            class="viewport-select"
            ref={(node) => (viewportSelect = node)}
            aria-label={t("viewport.size")}
            title={t(
              viewport()?.mode === "fixed" && viewport()?.source === "agent"
                ? "viewport.agentChose"
                : "viewport.size",
            )}
            disabled={disabled() || !viewport()}
            onChange={(event) => pickViewport(event.currentTarget.value)}
          >
            <option value="auto">{t("viewport.fit")}</option>
            <For each={PRESETS}>
              {(id) => (
                <option value={id}>
                  {t("viewport.preset", {
                    name: t(VIEWPORT_PRESETS[id].label),
                    width: pixels(VIEWPORT_PRESETS[id].width),
                    height: pixels(VIEWPORT_PRESETS[id].height),
                  })}
                </option>
              )}
            </For>
            {/* Shows a custom size in effect, so picking "Custom size…" always changes the
                value and opens the editor, even to edit that size. */}
            <option value="current" hidden disabled>
              {viewportChoice(viewport()) === "custom"
                ? t("viewport.current", {
                    width: pixels(viewport()?.width ?? 0),
                    height: pixels(viewport()?.height ?? 0),
                  })
                : ""}
            </option>
            <option value="custom">{t("viewport.custom")}</option>
          </select>
          <button
            type="button"
            class="toolbar-button"
            title={t("viewport.rotate")}
            aria-label={t("viewport.rotate")}
            hidden={viewport()?.mode !== "fixed"}
            disabled={disabled()}
            onClick={() => {
              const current = viewport();
              if (current?.mode !== "fixed") return;
              setViewport({
                mode: "fixed",
                width: current.height,
                height: current.width,
                mobile: current.mobile,
              });
            }}
          >
            <RotateIcon />
          </button>
        </div>
        <span class="divider" aria-hidden="true" />
        <button
          type="button"
          class="toolbar-button devtools-toggle"
          title={devtoolsLabel()}
          aria-label={devtoolsLabel()}
          aria-pressed={selected()?.devtools ? "true" : "false"}
          disabled={disabled()}
          onClick={() => {
            const scope = selected();
            if (scope) void send("/browser/devtools", { open: !scope.devtools });
          }}
        >
          <DevToolsIcon />
        </button>
        <button
          type="button"
          class="toolbar-button select-compatibility"
          title={selectMenusLabel()}
          aria-label={selectMenusLabel()}
          aria-pressed={selected()?.nativeSelectCompatibility ? "true" : "false"}
          disabled={disabled()}
          onClick={() => {
            const scope = selected();
            if (scope)
              void send("/browser/select-compatibility", {
                enabled: !scope.nativeSelectCompatibility,
              });
          }}
        >
          <SelectMenusIcon />
        </button>
        {/* On a touch screen the picture cannot open the keyboard, so this button
            focuses a field of the dock's own and the dock types what it gets into the
            page. Shown under a coarse pointer only (CSS). */}
        <button
          type="button"
          class="toolbar-button keyboard-toggle"
          title={keyboardLabel()}
          aria-label={keyboardLabel()}
          aria-pressed={typingOpen() ? "true" : "false"}
          disabled={!inControl()}
          // Keeps focus in the field, so a second tap closes the keyboard instead of
          // blurring the field and opening it again.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (document.activeElement === typingField) typingField.blur();
            else typingField.focus();
          }}
        >
          <KeyboardIcon />
        </button>
      </div>
      {/* Headless Chrome draws no alert, confirm, or prompt, and the page waits for
          an answer, so the dock asks it. */}
      <div
        class="row dialog-row"
        ref={(node) => (dialogRow = node)}
        hidden={!dialog()}
        role="alertdialog"
        aria-label={t("dialog.label")}
      >
        <span
          class="dialog-message"
          title={dialog()?.message ?? ""}
          textContent={dialog() ? dialog()?.message || t("dialog.confirm") : ""}
        />
        <input
          ref={(node) => (dialogInput = node)}
          type="text"
          class="dialog-input"
          autocomplete="off"
          aria-label={t("dialog.answer")}
          hidden={dialog()?.type !== "prompt"}
          disabled={pending() || !usable()}
          // Frames have no forms, so Enter and Escape answer by hand.
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== "Escape") return;
            event.preventDefault();
            answerDialog(event.key === "Enter");
          }}
        />
        <button
          type="button"
          class="dialog-button"
          hidden={dialog()?.type === "alert"}
          disabled={pending() || !usable()}
          onClick={() => answerDialog(false)}
        >
          {t("common.cancel")}
        </button>
        <button
          type="button"
          class="dialog-button"
          disabled={pending() || !usable()}
          onClick={() => answerDialog(true)}
        >
          {t("dialog.ok")}
        </button>
      </div>
      {/* Console problems on the visible page: the badge opens this compact list
          under the address bar and grows the dock. */}
      <section id="console" class="console" hidden={!consoleOpen()} aria-label={t("console.label")}>
        <p class="console-header">{t("console.header")}</p>
        <ol
          class="console-list"
          ref={(node) => (consoleList = node)}
          tabindex="0"
          role="log"
          aria-label={t("console.list")}
        >
          <For each={consoleEntries() ?? []} keyed={false}>
            {(entry) => (
              <li class="console-row" data-level={entry().level}>
                <span class="console-level">
                  {t(entry().level === "error" ? "console.error" : "console.warning")}
                </span>
                <span class="console-message" title={entry().message}>
                  {entry().message}
                </span>
                <span class="console-source">{entry().source}</span>
              </li>
            )}
          </For>
          <Show when={consoleEntries()?.length === 0}>
            <li class="console-empty">{t("console.empty")}</li>
          </Show>
        </ol>
      </section>
      {/* Focusable for the keyboard, but never seen: what it gets goes to the page. */}
      <textarea
        ref={(node) => (typingField = node)}
        class="typing-field"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        aria-label={t("dock.typingField")}
        onInput={onTypingInput}
        onKeyDown={(event) => {
          // With nothing typed here, Backspace changes no text, so it goes as a key.
          if (event.key === "Backspace" && !typingField.value) sendTyping(keyPress("Backspace"));
        }}
        onFocus={() => setTypingOpen(true)}
        onBlur={() => {
          typed = "";
          typingField.value = "";
          setTypingOpen(false);
        }}
      />
    </>
  );
};
