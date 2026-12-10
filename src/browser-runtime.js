import crypto from "node:crypto";
import { GUEST_CLIPBOARD_TEXT_MAX } from "@openchamber/sdk";
import { authNoticeText } from "./basic-auth.js";
import { createBrowserActions } from "./browser-actions.js";
import { connectCdp } from "./cdp-client.js";
import { createChromeProcess } from "./chrome-process.js";
import { MENU_BINDING, MENU_WORLD, createContextMenu } from "./context-menu.js";
import { createDevTools } from "./devtools.js";
import { createInspector } from "./inspector.js";
import { domainGrants, networkGrants, originGrants } from "./config.js";
import { createNativeSelectCompatibility } from "./native-select-compatibility.js";
import { PhraseError } from "./phrase.js";
import { createPolicyProxy } from "./policy-proxy.js";
import { t } from "./messages.ts";
import { createSurface } from "./surface.js";
import { applyViewport, fitPanel, presetViewport, viewerScale } from "./viewports.js";

const boundedText = (value, maximum = 1_000) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maximum);

const createTab = (targetId, sessionId, openerId) => ({
  targetId,
  sessionId,
  openerId,
  // A page target's main frame shares the target's id.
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
  // A sign-in the page asked for and the service could not give, for the agent,
  // kept while the tab shows the refusal page that came with it.
  authNotice: null,
  // Requests that got stored credentials; a second challenge means they were refused.
  authAnswered: new Set(),
  compatibility: null,
  lastActive: 0,
  // An alert, confirm, or prompt waiting for the viewer's answer in the dock.
  dialog: null,
});

// The sign-in notice leads. The agent reads how to get the credentials; the
// dock's console, in the viewer's locale, only what the site asked.
const problemsOf = (current, viewerLocale = null) => {
  if (!current) return [];
  const notice = current.authNotice;
  const message = !notice
    ? null
    : viewerLocale
      ? t(
          notice.rejected ? "console.signInRefused" : "console.signIn",
          { origin: notice.origin },
          viewerLocale,
        )
      : notice.message;
  return [
    ...(notice ? [{ level: "error", message, source: "http-auth" }] : []),
    ...current.problems,
  ];
};

const isScopePage = (info, contextId) =>
  info?.type === "page" && info.browserContextId === contextId && info.subtype !== "prerender";

const addProblem = (current, problem) => {
  if (!problem.message) return;
  current.problems.push(problem);
  if (current.problems.length > 50) current.problems.shift();
};

// A kept profile's pages live in its own context, the only one Chrome writes
// to disk. Other contexts there are DevTools frontends the service created.
const profileContext = async (cdp) => {
  const created = new Set((await cdp.send("Target.getBrowserContexts")).browserContextIds);
  const { targetInfos } = await cdp.send("Target.getTargets");
  const id = targetInfos.find(
    (info) => info.browserContextId && !created.has(info.browserContextId),
  )?.browserContextId;
  if (!id) throw new Error("Chrome reported no page in its profile's own browser context");
  return id;
};

// profile, from project-profiles.js, shares a project's Chrome on a kept
// profile instead of starting one for this chat; the chat keeps its own tabs.
export const createBrowserRuntime = ({
  chromePath = null,
  extensions = [],
  noSandbox = false,
  allowedOrigins = [],
  allowedNetworks = [],
  allowedDomains = [],
  configPath = null,
  devServers = null,
  profile = null,
  basicAuth = null,
  authCommand = null,
} = {}) => {
  const chrome = profile ? null : createChromeProcess({ chromePath, extensions, noSandbox });
  const proxy = profile
    ? null
    : createPolicyProxy({
        grants: [
          ...originGrants(allowedOrigins),
          ...networkGrants(allowedNetworks),
          ...domainGrants(allowedDomains),
        ],
        configPath,
        devServerGrants: devServers ? () => devServers.grants() : null,
      });
  const shutdownController = new AbortController();
  const tabs = new Map();
  const sessions = new Map();
  const attaching = new Map();
  const backgroundTargets = new Set();
  // Tabs browser.open opened for the agent, oldest first; browser.close may close only these.
  const agentTargets = new Set();
  let lastUsedTargetId = null;
  let targetCreation = Promise.resolve();
  const tabListeners = new Set();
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
  const deathListeners = new Set();
  // 'auto' follows the viewer's panel; 'fixed' keeps a chosen size. The source
  // says who chose it, so an agent's size is not replaced by a panel resize.
  let viewportConfig = { mode: "auto", source: "viewer", mobile: false, fixed: null, panel: null };
  // Pages render at the viewer's pixel ratio once the headless screen has it.
  let requestedScale = 1;
  let scale = 1;
  // The primary screen's id and CSS size, or false where Chrome cannot change it.
  let primaryScreen = null;

  const effectiveViewport = () => {
    const size =
      viewportConfig.mode === "fixed"
        ? viewportConfig.fixed
        : viewportConfig.panel
          ? fitPanel(viewportConfig.panel)
          : presetViewport("desktop");
    return {
      width: size.width,
      height: size.height,
      mobile: viewportConfig.mobile,
      deviceScaleFactor: scale,
    };
  };
  const devtoolsSize = () => ({
    ...(viewportConfig.panel ?? presetViewport("desktop")),
    deviceScaleFactor: scale,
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
      return { mode: viewportConfig.mode, source: viewportConfig.source, width, height, mobile };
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
        active: current.targetId === activeTargetId,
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
    // Frame pixels per CSS pixel.
    get scale() {
      return scale;
    },
    // Text copied from the page menu or DevTools, for the dock to put on the viewer's clipboard.
    get copyRequest() {
      if (!copyRequest || Date.now() - copyRequest.at > 10_000) return null;
      return { id: copyRequest.id, text: copyRequest.text };
    },
    get problemCounts() {
      const problems = problemsOf(activeTab());
      return {
        errors: problems.filter((problem) => problem.level === "error").length,
        warnings: problems.filter((problem) => problem.level === "warning").length,
      };
    },
    // With viewerLocale, for the dock's console rather than the agent.
    consoleProblems(targetId = activeTargetId, viewerLocale = null) {
      return problemsOf(tabs.get(targetId), viewerLocale).map((problem) => ({ ...problem }));
    },
    clearConsoleProblems(targetId = activeTargetId) {
      const current = tabs.get(targetId);
      if (!current) return;
      current.problems.length = 0;
      current.authNotice = null;
    },
  };

  const pageOf = (current) => ({
    cdp,
    contextId,
    targetId: current.targetId,
    sessionId: current.sessionId,
  });

  const notifyTabs = () => {
    for (const listener of tabListeners) listener();
  };

  // Coalesced: events during a read schedule one more read. A failed read keeps
  // the last known state. History entries carry the live document title.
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
          if (typeof entries[index]?.url === "string" && entries[index].url)
            current.url = entries[index].url;
        } catch {}
        // oxlint-disable-next-line no-unmodified-loop-condition -- close() sets it while the loop awaits.
      } while (current.navigationStale && !closed && tabs.get(current.targetId) === current);
    })().finally(() => {
      current.navigationRefresh = null;
    });
    return current.navigationRefresh;
  };

  // Chrome delays title notifications, so a painting page rereads its
  // navigation state at most twice a second.
  const scheduleNavigationRefresh = (current) => {
    if (current.navigationTimer) return;
    current.navigationTimer = setTimeout(() => {
      current.navigationTimer = null;
      if (tabs.get(current.targetId) === current) void refreshNavigation(current);
    }, 500);
    current.navigationTimer.unref?.();
  };

  const activate = async (current) => {
    if (activeTargetId === current.targetId || tabs.get(current.targetId) !== current) return;
    const previous = activeTab();
    if (previous) inspector.endTab(previous.sessionId);
    // shortcut: DevTools close when another tab comes forward instead of
    // following it; reopen them there if switching tabs while inspecting is common.
    if (devtools?.targetId) void devtools.close();
    activeTargetId = current.targetId;
    activations += 1;
    current.lastActive = activations;
    void contextMenu.close();
    surface.retarget();
    notifyTabs();
    // Chrome can defer input and frames for a page that is not in front.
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
    if (devtools?.targetId === targetId) void devtools.close();
    if (activeTargetId !== targetId) {
      notifyTabs();
      return;
    }
    activeTargetId = null;
    surface.retarget();
    const fallback =
      tabs.get(current.openerId) ??
      [...tabs.values()].reduce(
        (best, candidate) => (!best || candidate.lastActive > best.lastActive ? candidate : best),
        null,
      );
    if (fallback) void activate(fallback);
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
        reportError: (message) =>
          addProblem(current, { level: "error", message, source: "browser" }),
      });
      tabs.set(targetId, current);
      sessions.set(sessionId, current);
      await Promise.all([
        cdp.sendSession(sessionId, "Page.enable"),
        cdp.sendSession(sessionId, "Runtime.enable"),
        cdp.sendSession(sessionId, "Log.enable"),
        cdp.sendSession(sessionId, "Runtime.addBinding", {
          name: MENU_BINDING,
          executionContextName: MENU_WORLD,
        }),
        ...(tabUserAgent
          ? [cdp.sendSession(sessionId, "Emulation.setUserAgentOverride", tabUserAgent)]
          : []),
        // Chrome raises sign-in challenges only for requests it pauses. Pausing
        // documents is enough: the page's other requests reuse the sign-in.
        // Without basicAuth entries or the hand-over in config.json there is no
        // store, and no request waits.
        ...(basicAuth
          ? [
              cdp.sendSession(sessionId, "Fetch.enable", {
                handleAuthRequests: true,
                patterns: [{ urlPattern: "*", resourceType: "Document" }],
              }),
            ]
          : []),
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
    // In a project's shared Chrome, this chat's pages are the ones it opened,
    // which openTab attaches, and the ones its tabs open.
    if (
      event.method === "Target.targetCreated" &&
      isScopePage(info, contextId) &&
      (!profile || tabs.has(info.openerId) || attaching.has(info.openerId))
    ) {
      // Pages the site opens (popups, target=_blank) come to the front like in a
      // browser; a tab the agent opened in the background stays behind.
      void attachTab(info.targetId, info.openerId ?? null)
        .then(async (current) => {
          await targetCreation;
          return backgroundTargets.delete(current.targetId) ? current : activate(current);
        })
        .catch(() => {});
    } else if (event.method === "Target.targetInfoChanged" && info) {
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

  // Headless Chrome draws no page dialog, and the page stops until one is
  // answered. Leaving a page always goes ahead; an agent cannot answer, so its
  // alerts are accepted and its confirms and prompts dismissed, and the action
  // reports them. Anything else waits for the viewer in the dock.
  let actionDialogs = null;
  const answerDialog = (current, accept, promptText) => {
    current.dialog = null;
    return cdp.sendSession(current.sessionId, "Page.handleJavaScriptDialog", {
      accept,
      ...(promptText === undefined ? {} : { promptText }),
    });
  };
  const answerForAgent = (current) => {
    const { type, message } = current.dialog;
    const accept = type === "alert" || type === "beforeunload";
    actionDialogs?.push({ type, message, answer: accept ? "accepted" : "dismissed" });
    void answerDialog(current, accept).catch(() => {});
  };
  const dialogListeners = new Set();
  const openDialog = (current, { type, message, defaultPrompt }) => {
    current.dialog = {
      type,
      message: boundedText(message),
      defaultPrompt: boundedText(defaultPrompt),
    };
    if (type === "beforeunload") void answerDialog(current, true).catch(() => {});
    else if (runtime.agentActive) answerForAgent(current);
    else for (const listener of dialogListeners) listener();
  };
  runtime.onDialog = (listener) => {
    dialogListeners.add(listener);
    return () => dialogListeners.delete(listener);
  };

  // Stored credentials answer the challenge once per request. Without them, or
  // when the server refuses them, Chrome shows the server's refusal page. Only
  // the top-level page then tells the agent how to get the user's credentials:
  // a frame inside it, which the page chose, asks for nothing. The notice names
  // the origin only, never the realm, which is text the server chose.
  const answerAuth = (current, params) => {
    const respond = (authChallengeResponse) =>
      cdp
        .sendSession(current.sessionId, "Fetch.continueWithAuth", {
          requestId: params.requestId,
          authChallengeResponse,
        })
        .catch(() => {});
    const challenge = params.authChallenge ?? {};
    if (challenge.source !== "Server" || !basicAuth)
      return void respond({ response: "CancelAuth" });
    const origin = challenge.origin;
    const rejected = current.authAnswered.has(params.requestId);
    if (rejected) basicAuth.reject(origin);
    const credentials = rejected ? null : basicAuth.lookup(origin);
    if (credentials) {
      if (current.authAnswered.size > 100) current.authAnswered.clear();
      current.authAnswered.add(params.requestId);
      current.authNotice = null;
      return void respond({
        response: "ProvideCredentials",
        username: credentials.username,
        password: credentials.password,
      });
    }
    current.authAnswered.delete(params.requestId);
    if (params.resourceType === "Document" && params.frameId === current.mainFrameId) {
      const intake = basicAuth.challenge(origin);
      current.authNotice = {
        origin,
        rejected,
        // The refusal page for this address commits next, and the notice stays with it.
        refusalUrl: params.request?.url ?? null,
        message: authNoticeText({
          // The command names the origin as the store keeps it.
          origin: intake?.origin ?? origin,
          intakeUrl: intake?.url ?? null,
          nodePath: authCommand?.nodePath ?? "node",
          entryPath: authCommand?.entryPath ?? "service/main.js",
          rejected,
        }),
      };
    }
    void respond({ response: "CancelAuth" });
  };

  const handleEvent = (event) => {
    if (!event.sessionId) {
      handleTargetEvent(event);
      return;
    }
    const current = sessions.get(event.sessionId);
    if (!current) return;
    if (event.method === "Fetch.requestPaused") {
      void cdp
        .sendSession(current.sessionId, "Fetch.continueRequest", {
          requestId: event.params.requestId,
        })
        .catch(() => {});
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
        // A new document starts with no problems, like the DevTools console.
        current.problems.length = 0;
        contextMenu.forget(current.sessionId);
        current.url = event.params.frame.url;
        // A navigation that left before its refusal page committed takes the notice along.
        if (
          current.authNotice?.refusalUrl &&
          current.authNotice.refusalUrl === event.params.frame.url
        )
          current.authNotice.refusalUrl = null;
        else current.authNotice = null;
        void refreshNavigation(current);
      }
      current.compatibility.frameNavigated(event.params.frame.id);
    }
    if (event.method === "Page.frameDetached" && event.params.frameId) {
      current.compatibility.frameDetached(event.params.frameId);
    }
    if (
      event.method === "Page.navigatedWithinDocument" &&
      event.params.frameId === current.mainFrameId
    ) {
      current.url = event.params.url;
      void refreshNavigation(current);
    }
    if (
      event.method === "Page.frameStartedLoading" &&
      event.params.frameId === current.mainFrameId
    ) {
      current.isLoading = true;
    }
    if (
      event.method === "Page.frameStoppedLoading" &&
      event.params.frameId === current.mainFrameId
    ) {
      current.isLoading = false;
      void refreshNavigation(current);
    }
    if (event.method === "Page.screencastFrame") scheduleNavigationRefresh(current);
    if (event.method === "Page.javascriptDialogOpening") openDialog(current, event.params);
    if (event.method === "Page.javascriptDialogClosed") {
      current.dialog = null;
      if (current.viewportStale)
        void applyViewport(cdp, current.sessionId, effectiveViewport()).catch(() => {});
      current.viewportStale = false;
    }
    if (event.method === "Runtime.bindingCalled" && event.params.name === MENU_BINDING) {
      contextMenu.handleBinding(current.sessionId, event.params);
    }
    if (event.method === "Runtime.consoleAPICalled") {
      if (event.params.type !== "warning" && event.params.type !== "error") return;
      const message = event.params.args
        ?.map((arg) => arg.value ?? arg.description)
        .filter(Boolean)
        .join(" ");
      addProblem(current, {
        level: event.params.type,
        message: boundedText(message),
        source: "console",
      });
    }
    if (event.method === "Log.entryAdded") {
      const entry = event.params.entry;
      if (entry?.level !== "warning" && entry?.level !== "error") return;
      addProblem(current, {
        level: entry.level,
        message: boundedText(entry.text),
        source: boundedText(entry.source || "log", 120),
      });
    }
  };

  const start = async () => {
    let nextCdp = null;
    let nextContextId = null;
    try {
      const [proxyAddress, processInfo] = await (profile
        ? profile.ensure(shutdownController.signal)
        : Promise.all([proxy.listen(), chrome.ensure()]));
      if (closed) throw new Error("Browser runtime is closed");
      nextCdp = await connectCdp(processInfo.endpoint);
      if (profile) {
        nextContextId = await profileContext(nextCdp);
      } else {
        const context = await nextCdp.send("Target.createBrowserContext", {
          proxyServer: proxyAddress,
          proxyBypassList: "<-loopback>",
        });
        if (typeof context.browserContextId !== "string")
          throw new Error("Chrome returned no browser context id");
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
        onCopy: (text) => offerCopy(text, { devtools: true }),
      });
      cdp.onClose(markDead);
      eventCleanup = cdp.onEvent(handleEvent);
      await cdp.send("Target.setDiscoverTargets", { discover: true });
      await applyScale();
    } catch (error) {
      if (!profile && nextContextId && nextCdp?.isOpen) {
        await nextCdp
          .send("Target.disposeBrowserContext", { browserContextId: nextContextId })
          .catch(() => {});
      }
      nextCdp?.close();
      throw error;
    }
  };

  const ensureStarted = async () => {
    if (closed) throw new Error("Browser runtime is closed");
    if (dead) throw dead;
    if (cdp?.isOpen && contextId) return;
    if (!startupPromise)
      startupPromise = start().catch((error) => {
        startupPromise = null;
        throw error;
      });
    await startupPromise;
  };

  const openTab = async ({ background = false } = {}) => {
    await ensureStarted();
    // The target-created handler waits for this, so it knows a background tab
    // before it could bring the tab forward. Each tab gets its own window:
    // Chrome stops painting a tab that sits behind another in its window, and
    // a capture of it can then wait for a frame that never comes.
    const creation = cdp
      .send("Target.createTarget", {
        url: "about:blank",
        browserContextId: contextId,
        newWindow: true,
        background,
      })
      .then((target) => {
        if (typeof target.targetId !== "string")
          throw new Error("Chrome returned no page target id");
        // The target-created handler skips this chat's own tabs in a shared Chrome.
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
    if (!pagePromise)
      pagePromise = openTab().finally(() => {
        pagePromise = null;
      });
    return pageOf(await pagePromise);
  };

  // Agent actions name a tab from browser.snapshot's tabs. Without one they use
  // the tab the agent last used, else its newest, else the one the viewer sees,
  // as OpenChamber's tool tells agents. An id this browser did not issue is
  // refused, never replaced by another tab.
  const agentTab = async (tabId) => {
    if (tabId === undefined) {
      const own = tabs.get(lastUsedTargetId) ?? tabs.get([...agentTargets].at(-1));
      if (own) return own;
      await runtime.ensurePage();
      return activeTab();
    }
    const current = tabs.get(tabId);
    if (!current)
      throw new Error(
        `This chat's browser has no tab ${JSON.stringify(String(tabId))}. Use an id from browser.snapshot's tabs.`,
      );
    return current;
  };
  const useTab = (current) => {
    lastUsedTargetId = current.targetId;
    return pageOf(current);
  };
  runtime.agentPage = async (tabId) => useTab(await agentTab(tabId));

  // The shared surface shows the active tab, or its DevTools while they are open.
  runtime.surfacePage = async () => {
    const page = await runtime.ensurePage();
    return devtools?.targetId === page.targetId ? devtools.page : page;
  };

  // browser.open without a tab never replaces the viewer's page: it opens a
  // background tab, unless the viewer is on an untouched blank tab. Either
  // way the page is the agent's, so browser.close may close it.
  runtime.agentOpenPage = async (tabId) => {
    const current = await agentTab(tabId);
    if (tabId !== undefined) return useTab(current);
    const untouched = current.url === "about:blank" && !current.canGoBack && !current.canGoForward;
    const opened = untouched ? current : await openTab({ background: true });
    agentTargets.delete(opened.targetId);
    agentTargets.add(opened.targetId);
    return useTab(opened);
  };

  // Without a tab, browser.close closes the agent's most recent one. A tab the
  // viewer or a page opened is refused, never closed.
  runtime.agentCloseTab = async (tabId) => {
    const targetId = tabId ?? [...agentTargets].at(-1);
    if (targetId === undefined)
      throw new Error(
        "The agent has no tab of its own open in this chat's browser; browser.close closes only tabs browser.open opened.",
      );
    if (!tabs.has(targetId))
      throw new Error(
        `This chat's browser has no tab ${JSON.stringify(String(targetId))}. Use an id from browser.snapshot's tabs.`,
      );
    if (!agentTargets.has(targetId))
      throw new Error(
        `Tab ${JSON.stringify(targetId)} was not opened by the agent, so it stays open; browser.close closes only tabs browser.open opened.`,
      );
    await cdp.send("Target.closeTarget", { targetId });
    removeTab(targetId);
    return targetId;
  };

  // The active tab decides; other tabs follow on a best-effort basis.
  runtime.setNativeSelectCompatibility = async (enabled) => {
    await runtime.ensurePage();
    const active = activeTab();
    await active.compatibility.setEnabled(enabled);
    nativeSelectEnabled = enabled;
    await Promise.allSettled(
      [...tabs.values()]
        .filter((current) => current !== active)
        .map((current) => current.compatibility.setEnabled(enabled)),
    );
  };

  const applyViewportToTabs = async () => {
    // Starting the browser can change the pixel ratio, so the size comes after.
    const page = await runtime.ensurePage();
    const viewport = effectiveViewport();
    // A page stopped by a dialog takes no new size until it is answered, and
    // the dock grows for the dialog, so its tab takes the size once it closes.
    const ready = [...tabs.values()].filter((current) => {
      current.viewportStale = current.dialog !== null;
      return !current.viewportStale;
    });
    if (ready.some((current) => current.sessionId === page.sessionId))
      await applyViewport(page.cdp, page.sessionId, viewport);
    await Promise.allSettled(
      ready
        .filter((current) => current.sessionId !== page.sessionId)
        .map((current) => applyViewport(cdp, current.sessionId, viewport)),
    );
  };

  // Chrome caps a screencast at its screen's pixel ratio, whatever a page
  // emulates, so the headless screen takes the viewer's ratio. Its size in CSS
  // pixels stays, so sites see only devicePixelRatio change, as on the
  // viewer's own display.
  const applyScale = async () => {
    if (requestedScale === scale || primaryScreen === false || !cdp) return;
    const next = requestedScale;
    try {
      if (!primaryScreen) {
        const [screen] = (await cdp.send("Emulation.getScreenInfos")).screenInfos;
        primaryScreen = { id: screen.id, width: screen.width, height: screen.height };
      }
      // Takes device pixels; getScreenInfos answers in CSS pixels.
      await cdp.send("Emulation.updateScreen", {
        screenId: primaryScreen.id,
        width: Math.round(primaryScreen.width * next),
        height: Math.round(primaryScreen.height * next),
        devicePixelRatio: next,
      });
    } catch {
      // Chrome before Emulation.updateScreen keeps 1x frames.
      primaryScreen ||= false;
      return;
    }
    scale = next;
    const viewport = effectiveViewport();
    await Promise.allSettled(
      [...tabs.values()].map(async (current) => {
        if (current.dialog) {
          current.viewportStale = true;
          return;
        }
        // A live ratio change leaves a mobile page without a viewport tag at a
        // fraction of its 980px fallback width until the emulation starts over.
        if (viewport.mobile)
          await cdp.sendSession(current.sessionId, "Emulation.clearDeviceMetricsOverride");
        await applyViewport(cdp, current.sessionId, viewport);
      }),
    );
    await devtools?.resize(devtoolsSize());
  };

  runtime.configureViewport = async ({ mode, source, width, height, mobile }) => {
    viewportConfig = {
      ...viewportConfig,
      mode,
      source,
      fixed: mode === "fixed" ? { width, height } : viewportConfig.fixed,
      mobile: typeof mobile === "boolean" ? mobile : viewportConfig.mobile,
    };
    await applyViewportToTabs();
  };

  runtime.applyAgentViewport = (mode) => {
    const preset = presetViewport(mode);
    return preset
      ? runtime.configureViewport({ mode: "fixed", source: "agent", ...preset })
      : runtime.configureViewport({ mode: "auto", source: "agent", mobile: false });
  };

  // The CSS size the viewer's panel can show. A fixed viewport keeps its own
  // size and the host letterboxes it.
  runtime.setPanelSize = async (size) => {
    viewportConfig = { ...viewportConfig, panel: { width: size.width, height: size.height } };
    requestedScale = viewerScale(size.scale);
    await applyScale();
    if (viewportConfig.mode === "auto") await applyViewportToTabs();
    // DevTools always fill the panel, whatever size the page keeps.
    await devtools?.resize(devtoolsSize());
    const { width, height } = effectiveViewport();
    return { width, height };
  };

  // Dock commands return once Chrome accepts them; loading and history state
  // follow page events, so a slow page can still be stopped.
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
        await devtools
          .open(page.targetId, { size: devtoolsSize(), colorScheme: parameters.colorScheme })
          .catch(async (error) => {
            await devtools.close();
            throw error;
          });
      } else {
        await devtools?.close();
      }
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
      if (url.protocol !== "http:" && url.protocol !== "https:")
        throw new PhraseError("error.absoluteUrl");
      runtime.clearConsoleProblems();
      const result = await send("Page.navigate", { url: url.href });
      if (result.errorText)
        throw new PhraseError("error.navigationFailed", { reason: result.errorText });
    } else if (name === "back" || name === "forward") {
      const history = await send("Page.getNavigationHistory");
      const entry = history.entries?.[history.currentIndex + (name === "back" ? -1 : 1)];
      if (!entry)
        throw new PhraseError(name === "back" ? "error.nothingBack" : "error.nothingForward");
      await send("Page.navigateToHistoryEntry", { entryId: entry.id });
    } else if (name === "reload") {
      runtime.clearConsoleProblems();
      await send("Page.reload");
    } else if (name === "stop") {
      // Chrome refuses Page.stopLoading until a cross-document navigation
      // commits. The document's own stop, from a world the page cannot patch,
      // covers that window.
      await send("Page.stopLoading").catch(async () => {
        const world = await send("Page.createIsolatedWorld", {
          frameId: current.mainFrameId,
          worldName: "openchamber-stop",
        });
        await send("Runtime.evaluate", {
          contextId: world.executionContextId,
          expression: "window.stop()",
        });
      });
    } else {
      throw new Error(`Unsupported browser command: ${name}`);
    }
    await refreshNavigation(current);
  };

  const execute = createBrowserActions(runtime);
  const surface = createSurface(runtime);

  // Text copied in the shared browser, for the dock to put on the viewer's clipboard.
  let copyRequest = null;
  const offerCopy = (text, { devtools: fromDevTools = false } = {}) => {
    copyRequest = {
      id: crypto.randomUUID(),
      text: text.length > GUEST_CLIPBOARD_TEXT_MAX ? null : text,
      at: Date.now(),
      devtools: fromDevTools,
    };
  };
  const contextMenu = createContextMenu({
    navigationState: () => ({ canGoBack: runtime.canGoBack, canGoForward: runtime.canGoForward }),
    readSelection: () => surface.clipboard(),
    onAction: (action, selection) => {
      if (action === "back" || action === "forward" || action === "reload") {
        void runtime.command(action).catch(() => {});
      } else if (action === "copy") {
        offerCopy(selection);
      }
    },
  });
  runtime.contextMenu = contextMenu;

  const inspector = createInspector({
    send: (sessionId, method, params) => cdp.sendSession(sessionId, method, params),
  });
  runtime.inspector = inspector;
  runtime.inspectorStart = async () => {
    await runtime.ensurePage();
    return inspector.start(activeTab());
  };

  runtime.perform = (action, parameters, callerSignal) => {
    if (closed) return Promise.reject(new Error("Browser runtime is closed"));
    if (runtime.controller === "user") {
      return Promise.reject(
        new Error("The user controls the browser. Wait for them to hand control back."),
      );
    }
    const signal = callerSignal
      ? AbortSignal.any([callerSignal, shutdownController.signal])
      : shutdownController.signal;
    const operation = actionQueue
      .catch(() => {})
      .then(async () => {
        signal.throwIfAborted();
        if (runtime.controller === "user") {
          throw new Error("The user controls the browser. Wait for them to hand control back.");
        }
        await contextMenu.close();
        runtime.agentActive = true;
        const dialogs = [];
        actionDialogs = dialogs;
        // A dialog nobody answered would stop the page under the agent.
        for (const current of tabs.values()) if (current.dialog) answerForAgent(current);
        try {
          const data = await execute(action, parameters, signal);
          await (
            tabs.get(data?.tabId ?? parameters?.tabId ?? lastUsedTargetId) ?? activeTab()
          )?.compatibility.whenIdle();
          return dialogs.length > 0 ? { ...data, dialogs } : data;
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
    await answerDialog(
      current,
      accept,
      current.dialog.type === "prompt" && accept ? (promptText ?? "") : undefined,
    );
  };
  runtime.surfaceFrame = (request) => surface.frame(request);
  runtime.surfaceInput = (events, theme) => surface.input(events, theme);
  runtime.surfaceControl = (controller) => surface.control(controller);
  runtime.surfaceResize = (size) => surface.resize(size);
  // DevTools copy some things themselves on Cmd/Ctrl+C, such as a selected
  // element in Elements; the host reads right after the chord, so that copy
  // goes out here instead of through the dock.
  runtime.surfaceClipboard = async () => {
    if (copyRequest?.devtools && copyRequest.text && Date.now() - copyRequest.at < 1_000) {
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
    // Credentials the user handed over to this chat's browser go with it.
    basicAuth?.close?.();
    shutdownController.abort(new DOMException("Browser runtime stopped", "AbortError"));
    let disposing = null;
    if (profile) {
      // The project's other chats keep this Chrome, so only this chat's
      // DevTools and tabs close, within five seconds should Chrome hang; a
      // page that will not close stays until Chrome does. A stopping service
      // has stopped Chrome already (see project-profiles.js).
      disposing = devtools?.dispose();
      let timer;
      await Promise.race([
        Promise.allSettled([
          disposing,
          ...(cdp?.isOpen
            ? [...tabs.keys()].map((targetId) => cdp.send("Target.closeTarget", { targetId }))
            : []),
        ]),
        new Promise((resolve) => {
          timer = setTimeout(resolve, 5_000);
        }),
      ]);
      clearTimeout(timer);
    } else {
      // This Chrome serves this runtime alone, so nothing in it needs undoing.
      // Stopping it first keeps it from outliving a service the host is about to
      // kill, and fails the CDP calls that the work below may still wait on.
      await chrome.close();
    }
    cdp?.close();
    // Closing the connection fails the DevTools commands still waiting.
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
    } else {
      await proxy.close();
    }
    contextId = null;
    tabs.clear();
    sessions.clear();
    activeTargetId = null;
  };

  return runtime;
};
