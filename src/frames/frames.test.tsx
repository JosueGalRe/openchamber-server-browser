import type {
  GuestServiceRequest,
  HostClient,
  HostReadyContext,
  SessionSnapshot,
} from "@openchamber/sdk";
import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { setLocale } from "../shared/i18n.ts";
import { Dock } from "./dock.tsx";
import { Inspector } from "./inspector.tsx";
import { followHostLocale } from "./locale.ts";

type Answer = { status: number; body: string } | undefined;

// The host as a frame sees it: a ready that may come again in another
// language, and the service's answers, with every request it was asked.
const connect = (answer: (request: GuestServiceRequest) => Answer) => {
  let ready: ((context: HostReadyContext) => void) | undefined;
  const asked: GuestServiceRequest[] = [];
  const context = (locale: string) =>
    ({ locale, theme: { mode: "dark", tokens: {} } }) as unknown as HostReadyContext;
  const host: Partial<HostClient> = {
    onReady: (listener) => {
      const previous = ready;
      ready = (next) => {
        previous?.(next);
        listener(next);
      };
      listener(context("en"));
      return () => {};
    },
    // Like every subscription of the host's, these answer at once with the last value.
    onDirectory: (listener) => {
      listener("/repo");
      return () => {};
    },
    onSession: (listener) => {
      listener({ id: "ses_1", title: "Checkout bug" } as SessionSnapshot);
      return () => {};
    },
    serviceRequest: (async (request: GuestServiceRequest) => {
      asked.push(request);
      return answer(request) ?? { status: 404, body: '{"error":"not found"}' };
    }) as HostClient["serviceRequest"],
    setHeight: async () => {},
    toast: async () => {},
  };
  followHostLocale(host as HostClient);
  const speak = (locale: string): void => {
    ready?.(context(locale));
    flush();
  };
  return { host: host as HostClient, speak, asked };
};

let cleanup: (() => void) | null = null;
const mount = (view: (root: HTMLElement) => JSX.Element): HTMLElement => {
  const root = document.createElement("div");
  document.body.append(root);
  cleanup = render(() => view(root), root);
  flush();
  return root;
};

// Solid's dev build, which the tests run, reports a read it cannot track
// (STRICT_READ_UNTRACKED and kin) and a write where none belongs.
const diagnostics = (): string[] => {
  const seen: string[] = [];
  for (const level of ["warn", "error"] as const) {
    const original = console[level].bind(console);
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      const text = String(args[0]);
      if (/^\[[A-Z_]+\]/.test(text)) seen.push(text.split("\n")[0] ?? text);
      else original(...args);
    });
  }
  return seen;
};

afterEach(() => {
  cleanup?.();
  cleanup = null;
  document.body.innerHTML = "";
  setLocale("en");
  vi.restoreAllMocks();
});

const json = (value: unknown): Answer => ({ status: 200, body: JSON.stringify(value) });
const posted = (asked: GuestServiceRequest[], path: string): unknown[] =>
  asked
    .filter((request) => request.method === "POST" && request.path === path)
    .map((request) => JSON.parse(request.body ?? "null") as unknown);
const labelled = (root: HTMLElement, label: string): HTMLElement => {
  const found = root.querySelector<HTMLElement>(`[aria-label="${label}"]`);
  if (!found) throw new Error(`no ${label}`);
  return found;
};

const scope = {
  id: '["/repo","ses_1"]',
  directory: "/repo",
  sessionId: "ses_1",
  url: "https://shop.test/checkout",
  title: "Checkout",
  isLoading: false,
  canGoBack: true,
  canGoForward: false,
  nativeSelectCompatibility: false,
  nativeSelectCompatibilityError: "",
  devtools: false,
  tabs: [
    { id: "A", url: "https://shop.test/docs", title: "Docs", isLoading: false, active: false },
    {
      id: "B",
      url: "https://shop.test/checkout",
      title: "Checkout",
      isLoading: false,
      active: true,
    },
  ],
  viewport: { mode: "auto", width: 1146, height: 188, mobile: false },
  problems: { errors: 1, warnings: 2 },
  dialog: null,
};
const browserState = (overrides: object = {}, scopeOverrides: object = {}) => ({
  controller: "none",
  viewerInControl: false,
  selectedScopeId: scope.id,
  generation: 3,
  notice: null,
  copy: null,
  scopes: [{ ...scope, ...scopeOverrides }],
  ...overrides,
});

describe("the dock", () => {
  it("draws the chat's browser, and redraws it in OpenChamber's language when that changes", async () => {
    const seen = diagnostics();
    const { host, speak, asked } = connect((request) =>
      request.path === "/browser/state"
        ? json({
            ...browserState(),
            consoleProblems: [{ level: "error", message: "Widget failed", source: "console" }],
          })
        : json({}),
    );
    const root = mount((frame) => <Dock host={host} root={frame} />);
    const tabs = () => [...root.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent);
    await vi.waitFor(() => expect(tabs()).toEqual(["Docs", "Checkout"]));
    const address = labelled(root, "Address") as HTMLInputElement;
    expect(address.value).toBe("https://shop.test/checkout");
    expect(root.querySelector(".problem-errors")?.textContent).toBe("✕ 1");
    expect(root.querySelector(".viewport-select option")?.textContent).toBe("Fit panel");

    labelled(root, "1 error and 2 warnings on this page. Show them under the address bar.").click();
    await vi.waitFor(() =>
      expect(root.querySelector(".console-message")?.textContent).toBe("Widget failed"),
    );
    expect(root.classList.contains("console-open")).toBe(true);

    speak("es-SV");
    expect(labelled(root, "Atrás")).toBeTruthy();
    expect(labelled(root, "Dirección")).toBe(address);
    expect(root.querySelector(".viewport-select option")?.textContent).toBe("Ajustar al panel");
    expect(root.querySelector(".console-header")?.textContent).not.toContain("Errors");
    await vi.waitFor(() =>
      expect(asked.findLast((request) => request.path === "/browser/state")?.query?.locale).toBe(
        "es",
      ),
    );
    expect(seen).toEqual([]);
  });

  it("keeps what the user types in the address while the state polls, and navigates on Enter", async () => {
    const { host, asked } = connect((request) =>
      request.path === "/browser/state" || request.path === "/browser/navigate"
        ? json(browserState())
        : json({}),
    );
    const root = mount((frame) => <Dock host={host} root={frame} />);
    const address = labelled(root, "Address") as HTMLInputElement;
    await vi.waitFor(() => expect(address.value).toBe("https://shop.test/checkout"));
    address.value = "next.test";
    address.dispatchEvent(new Event("input", { bubbles: true }));
    const polls = asked.length;
    await vi.waitFor(() => expect(asked.length).toBeGreaterThan(polls), { timeout: 2_000 });
    expect(address.value).toBe("next.test");
    address.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await vi.waitFor(() =>
      expect(posted(asked, "/browser/navigate")).toEqual([{ url: "next.test", generation: 3 }]),
    );
    await vi.waitFor(() => expect(address.value).toBe("https://shop.test/checkout"));
  });

  it("asks the page's prompt and answers it with what the user typed", async () => {
    const dialog = { type: "prompt", message: "Coupon code?", defaultPrompt: "SAVE10" };
    const { host, asked } = connect((request) =>
      request.path === "/browser/state" ? json(browserState({}, { dialog })) : json(browserState()),
    );
    const root = mount((frame) => <Dock host={host} root={frame} />);
    const row = root.querySelector<HTMLElement>(".dialog-row");
    await vi.waitFor(() => expect(row?.hidden).toBe(false));
    expect(root.querySelector(".dialog-message")?.textContent).toBe("Coupon code?");
    const input = labelled(root, "Answer") as HTMLInputElement;
    expect(input.value).toBe("SAVE10");
    input.value = "SAVE20";
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await vi.waitFor(() =>
      expect(posted(asked, "/browser/dialog")).toEqual([
        { accept: true, text: "SAVE20", generation: 3 },
      ]),
    );
  });

  it("types into the page what the touch keyboard changed, in order", async () => {
    const { host, asked } = connect((request) =>
      request.path === "/browser/state"
        ? json(browserState({ controller: "user", viewerInControl: true }))
        : { status: 204, body: "" },
    );
    const root = mount((frame) => <Dock host={host} root={frame} />);
    await vi.waitFor(() =>
      expect(
        (labelled(root, "Type into the page with the keyboard") as HTMLButtonElement).disabled,
      ).toBe(false),
    );
    const field = root.querySelector<HTMLTextAreaElement>(".typing-field");
    if (!field) throw new Error("no typing field");
    const type = (value: string): void => {
      field.value = value;
      field.dispatchEvent(new Event("input", { bubbles: true }));
    };
    type("helo");
    type("hel");
    type("help\n");
    const keys = (key: string) => [
      { type: "key", action: "down", key, code: key, modifiers: expect.any(Object) },
      { type: "key", action: "up", key, code: key, modifiers: expect.any(Object) },
    ];
    await vi.waitFor(() => expect(posted(asked, "/browser/type")).toHaveLength(3));
    expect(posted(asked, "/browser/type")).toEqual([
      { events: [{ type: "text", text: "helo" }], generation: 3 },
      { events: keys("Backspace"), generation: 3 },
      { events: [{ type: "text", text: "p" }, ...keys("Enter")], generation: 3 },
    ]);
    expect(field.value).toBe("");
  });
});

describe("the inspector", () => {
  const batch = {
    cursor: 2,
    more: false,
    droppedConsole: 0,
    droppedNetwork: 0,
    tab: { title: "Checkout", url: "https://shop.test/checkout" },
    console: [
      {
        level: "error",
        text: "Widget failed",
        source: "https://shop.test/app.js",
        line: 4,
        timestamp: 0,
      },
      { level: "warning", text: "Slow image", source: null, line: null, timestamp: 0 },
    ],
    network: [
      {
        id: "1",
        method: "GET",
        url: "https://shop.test/checkout",
        status: 200,
        statusText: "OK",
        state: "complete",
        resourceType: "Document",
        mimeType: "text/html",
        encodedBytes: 2048,
        durationMs: 12.4,
        fromCache: false,
      },
    ],
  };
  const answers = (request: GuestServiceRequest): Answer => {
    if (request.path === "/inspector/start") return json({ captureId: "cap" });
    if (request.path === "/inspector/events")
      return json(request.query?.after === "0" ? batch : { ...batch, console: [], network: [] });
    if (request.path === "/inspector/request")
      return json({
        requestHeaders: [{ name: "Accept", value: "text/html" }],
        responseHeaders: [],
        bodyState: "not-requested",
        requestBody: null,
        responseBody: null,
        truncated: false,
      });
    return json({});
  };

  it("lists what it captures, filters it, shows a request, and switches language live", async () => {
    const seen = diagnostics();
    const { host, speak, asked } = connect(answers);
    const root = mount(() => <Inspector host={host} />);
    const rows = () =>
      [...root.querySelectorAll<HTMLElement>(".console-row")]
        .filter((row) => !row.hidden)
        .map((row) => row.querySelector(".text")?.textContent);
    await vi.waitFor(() => expect(rows()).toEqual(["Widget failed", "Slow image"]));
    expect(root.querySelector(".console-row .meta")?.textContent).toContain("app.js:5");
    expect(root.querySelector(".status")?.textContent).toBe("Capturing Checkout");

    const filter = root.querySelector<HTMLInputElement>(".filter input");
    if (!filter) throw new Error("no filter");
    filter.value = "SLOW";
    filter.dispatchEvent(new Event("input", { bubbles: true }));
    flush();
    expect(rows()).toEqual(["Slow image"]);

    root.querySelector<HTMLElement>(".network-row")?.click();
    flush();
    await vi.waitFor(() => expect(root.querySelector(".details")?.textContent).toContain("Accept"));
    expect(root.querySelector(".details")?.textContent).toContain("Request headers");

    speak("es");
    expect(document.title).toBe("Inspector del navegador");
    expect(root.querySelector(".status")?.textContent).toBe("Capturando Checkout");
    await vi.waitFor(() =>
      expect(root.querySelector(".details")?.textContent).toContain("Encabezados de la solicitud"),
    );
    expect(asked.findLast((request) => request.path === "/inspector/request")?.query?.locale).toBe(
      "es",
    );
    expect(seen).toEqual([]);
  });
});
