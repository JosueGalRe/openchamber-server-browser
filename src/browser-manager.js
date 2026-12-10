import { InspectorError } from "./inspector.js";
import { t } from "./messages.ts";
import { PhraseError } from "./phrase.js";
import { cssSize } from "./viewports.js";

const DEFAULT_MAX_SCOPES = 4;
const DEFAULT_IDLE_MS = 5 * 60_000;
const IDLE_SWEEP_INTERVAL_MS = 60_000;
// A scope can make room for a new one after this long without activity.
const EVICTABLE_AFTER_MS = 60_000;

const scopeId = ({ directory, sessionId }) => JSON.stringify([directory, sessionId]);

const knownScope = (context) =>
  context &&
  typeof context.directory === "string" &&
  context.directory.length > 0 &&
  typeof context.sessionId === "string" &&
  context.sessionId.length > 0;

// The page runs no script while its dialog is open, so a request that needs
// it would outlive OpenChamber's request timeout, which restarts the service.
const requireNoDialog = (entry, error = new PhraseError("error.dialogOpen")) => {
  if (entry.runtime.dialog) throw error;
  return entry;
};

export const createBrowserManager = ({
  createRuntime,
  maxScopes = DEFAULT_MAX_SCOPES,
  idleMs = DEFAULT_IDLE_MS,
  now = Date.now,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  // Called with the chats that have a browser whenever one opens or closes.
  onSessionsChanged = () => {},
}) => {
  if (typeof createRuntime !== "function")
    throw new Error("createBrowserManager requires a runtime factory");
  if (!Number.isInteger(maxScopes) || maxScopes < 1)
    throw new Error("maxScopes must be a positive integer");

  const scopes = new Map();
  let selectedScopeId = null;
  let controller = "none";
  // The viewer holding control, from the host's control notices and its input.
  let controllingViewer = null;
  let operationQueue = Promise.resolve();
  let frameState = null;
  let frameSequence = 0;
  let viewGeneration = 0;
  const frameControllers = new Set();
  const selectionWaiters = new Set();
  // The host reports the panel in device pixels when its CSS size changes; the
  // dock reports the ratio. Pages keep the CSS size worked out when the host
  // measured, so a ratio change alone (a window moving to another display)
  // does not shrink them. Only a panel measured before the first ratio report
  // is worked out again when that report arrives. The ratio goes along as
  // scale, at which pages and DevTools render.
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

  // Agent actions, dock commands, input, and a viewer's frame requests keep a
  // scope alive; the idle sweep and the scope bound look at this.
  const touch = (entry) => {
    if (entry) entry.lastActivityAt = now();
  };

  const selected = () => (selectedScopeId ? (scopes.get(selectedScopeId) ?? null) : null);

  // Viewers act on the picture they last drew, named by our frame sequence. A
  // view is the visible scope, its active tab, and whether its DevTools show;
  // input or a dock command made on a frame of an earlier view is refused so it
  // cannot land in this one.
  let view = { key: null, firstSequence: 1 };
  const observeView = () => {
    const entry = selected();
    const key = entry
      ? JSON.stringify([
          entry.id,
          entry.runtime.tabs?.find((tab) => tab.active)?.id ?? null,
          entry.runtime.devtoolsOpen === true,
        ])
      : null;
    if (key !== view.key) view = { key, firstSequence: frameSequence + 1 };
  };
  const shownEarlierView = (frameSeq) => {
    observeView();
    // 0 means the viewer has drawn nothing yet, so it acted on no picture.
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

  const reportSessions = () =>
    onSessionsChanged(Array.from(scopes.values(), (entry) => entry.sessionId));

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

  // With the visible browser closed, the one used last comes forward instead
  // of an empty panel. A failed resize leaves it at its last size.
  const selectLatest = () => {
    if (selectedScopeId) return null;
    const latest = [...scopes.values()].reduce(
      (best, candidate) =>
        !best || candidate.lastActivityAt > best.lastActivityAt ? candidate : best,
      null,
    );
    if (!latest) return null;
    select(latest);
    return surfaceSize ? latest.runtime.surfaceResize(surfaceSize).catch(() => {}) : null;
  };

  const ensureScope = async (context) => {
    if (!knownScope(context)) {
      throw new Error(
        "Browser actions require both project and chat context; this host did not provide them",
      );
    }
    const id = scopeId(context);
    const existing = scopes.get(id);
    if (existing) {
      return existing;
    }
    if (scopes.size >= maxScopes) {
      const oldest = [...scopes.values()]
        .filter((candidate) => now() - candidate.lastActivityAt >= EVICTABLE_AFTER_MS)
        .reduce(
          (best, candidate) =>
            !best || candidate.lastActivityAt < best.lastActivityAt ? candidate : best,
          null,
        );
      if (!oldest) {
        throw new PhraseError("error.scopeLimit", { max: maxScopes });
      }
      await removeScope(oldest);
      // Shutdown may have begun meanwhile, and it closes only the scopes it saw.
      if (closed) throw new Error("Browser manager is closed");
    }
    const entry = {
      id,
      directory: context.directory,
      sessionId: context.sessionId,
      runtime: createRuntime(context),
      lastActivityAt: now(),
      // Times the user handed this browser back; the handback wait compares them.
      handbacks: 0,
    };
    scopes.set(id, entry);
    reportSessions();
    if (notice && scopeId(notice) === id) notice = null;
    entry.runtime.onDead(() =>
      enqueue(async () => {
        if (scopes.get(id) !== entry) return;
        notice = {
          directory: entry.directory,
          sessionId: entry.sessionId,
          key: "notice.chromeStopped",
        };
        await removeScope(entry);
        await selectLatest();
      }).catch(() => {}),
    );
    // A tab switch changes what the dock commands act on, like a scope switch.
    entry.runtime.onTabsChanged(() => {
      if (selectedScopeId === entry.id) viewGeneration += 1;
    });
    if (!selectedScopeId) {
      select(entry);
      // The viewer's panel may have been measured before this scope existed.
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

  // Dock commands run while nobody holds the picture, or for the viewer that
  // does, and never for a toolbar that acted on a picture of an earlier view.
  const requireDockAccess = ({ viewer = null, frameSeq = null } = {}) => {
    if (
      controller !== "none" &&
      !(controller === "user" && viewer !== null && viewer === controllingViewer)
    ) {
      throw new PhraseError("error.dockLocked");
    }
    if (shownEarlierView(frameSeq)) throw new PhraseError("error.viewChanged");
  };

  const requireGeneration = (expectedGeneration) => {
    if (expectedGeneration !== viewGeneration) {
      throw new PhraseError("error.viewChanged");
    }
  };

  const dockCommand = (name, parameters, expectedGeneration, access) =>
    enqueue(async () => {
      requireDockAccess(access);
      requireGeneration(expectedGeneration);
      const entry = requireSelected();
      touch(entry);
      await entry.runtime.command(name, parameters);
    });

  let sweepTimer = null;
  const sweepIdleScopes = () =>
    enqueue(async () => {
      const cutoff = now() - idleMs;
      await Promise.all(
        [...scopes.values()].filter((entry) => entry.lastActivityAt <= cutoff).map(removeScope),
      );
      await selectLatest();
    });
  const scheduleSweep = () => {
    if (closed) return;
    sweepTimer = setTimer(() => {
      sweepTimer = null;
      void sweepIdleScopes()
        .catch(() => {})
        .finally(scheduleSweep);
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
        if (controller === "user") {
          throw new Error(
            'The user controls the browser. Wait for them to hand control back: the openchamber tool\'s wait.start with source "server-browser/handback" wakes this chat when they do.',
          );
        }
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
        // Whether the viewer asking holds control, so its dock can act.
        viewerInControl: controller === "user" && viewer !== null && viewer === controllingViewer,
        selectedScopeId,
        generation: viewGeneration,
        notice: notice
          ? {
              directory: notice.directory,
              sessionId: notice.sessionId,
              message: t(notice.key, {}, locale),
            }
          : null,
        copy: selected()?.runtime.copyRequest ?? null,
        // The visible tab's errors and warnings, only for a dock whose console is open.
        ...(problems
          ? { consoleProblems: selected()?.runtime.consoleProblems?.(undefined, locale) ?? [] }
          : {}),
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
          problems: entry.runtime.problemCounts ?? { errors: 0, warnings: 0 },
          agentActive: entry.runtime.agentActive === true,
          chromePid: entry.runtime.chromePid ?? null,
          handbacks: entry.handbacks,
          dialog: entry.runtime.dialog ?? null,
        })),
      };
    },
    // From the Work Status section, after the user confirmed. Not queued behind
    // an agent action: closing Chrome ends that action instead of waiting for it.
    closeScope(id) {
      const entry = scopes.get(id);
      if (!entry) return Promise.reject(new PhraseError("error.alreadyClosed"));
      return Promise.all([removeScope(entry), selectLatest()]);
    },
    // A viewer opens the browser of the chat it is looking at, before any agent
    // action. The dock reports that chat; the host does not attest it per request.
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
      const colorScheme = viewerTheme ? (viewerTheme.dark ? "dark" : "light") : null;
      return dockCommand("devtools", { open, colorScheme }, expectedGeneration, access);
    },
    setViewport({ mode, width, height, mobile }, expectedGeneration, access) {
      return enqueue(async () => {
        requireDockAccess(access);
        requireGeneration(expectedGeneration);
        const entry = requireSelected();
        touch(entry);
        await entry.runtime.configureViewport({ mode, source: "viewer", width, height, mobile });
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
        surfaceSize = { ...cssSize(surfaceViewport, ratio), scale: ratio };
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
          const waiter = { signal, resolve, reject, timer: null, onAbort: null };
          waiter.onAbort = () =>
            finishSelectionWaiter(
              waiter,
              signal.reason ?? new DOMException("Frame request cancelled", "AbortError"),
            );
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
      const combinedSignal = signal
        ? AbortSignal.any([signal, switchController.signal])
        : switchController.signal;
      let frame;
      try {
        frame = await entry.runtime.surfaceFrame({
          after: current?.sourceSequence ?? 0,
          wait,
          signal: combinedSignal,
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
      const wrapped = { ...frame, sequence: frameSequence };
      frameState = {
        scopeId: entry.id,
        sourceSequence: frame.sequence,
        sequence: frameSequence,
        frame: wrapped,
      };
      return wrapped;
    },
    surfaceInput(events, { viewer = null, frameSeq = null } = {}) {
      controller = "user";
      // The host sends input only from the viewer in control, ahead of its control notice.
      if (viewer) controllingViewer = viewer;
      return enqueue(async () => {
        const entry = requireSelected();
        if (shownEarlierView(frameSeq))
          throw new Error("The browser view changed before this input arrived");
        touch(entry);
        const { runtime } = entry;
        await runtime.surfaceControl("user");
        return runtime.surfaceInput(events, viewerTheme);
      });
    },
    // What the user types in the dock's own field, for a phone whose keyboard
    // the picture cannot open. It lands where the page's focus is, so only the
    // viewer holding control types; the tap that focused a field took it.
    typeText(events, expectedGeneration, access = {}) {
      return enqueue(async () => {
        if (controller !== "user" || !access.viewer || access.viewer !== controllingViewer) {
          throw new PhraseError("error.tapToType");
        }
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
        controllingViewer = nextController === "user" ? (viewer ?? controllingViewer) : null;
        return selected()?.runtime.surfaceControl(nextController);
      });
    },
    surfaceResize(size) {
      return enqueue(() => {
        surfaceViewport = size;
        surfaceSize = { ...cssSize(size, devicePixelRatio ?? 1), scale: devicePixelRatio ?? 1 };
        return requireSelected().runtime.surfaceResize(surfaceSize);
      });
    },
    // The inspector page follows the visible scope. Its calls stay out of the
    // operation queue so polling never waits behind an agent action; a new
    // selection answers CAPTURE_GONE and the page starts a fresh capture.
    inspectorStart() {
      return requireNoDialog(
        requireInspectable(),
        new InspectorError("DIALOG_OPEN"),
      ).runtime.inspectorStart();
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
      // Nothing to copy while a dialog stops the page; the viewer's clipboard stays.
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
      // Not behind queued work: a closing runtime stops its Chrome and fails
      // what is still waiting on it, and the host kills the service a few
      // seconds after asking it to stop.
      const closing = Promise.allSettled(
        Array.from(scopes.values(), (entry) => entry.runtime.close()),
      );
      return enqueue(async () => {
        await closing;
        scopes.clear();
        selectedScopeId = null;
        frameState = null;
      });
    },
  };
};
