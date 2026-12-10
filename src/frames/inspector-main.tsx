// The Browser inspector page's entry: it connects to the host, wears its theme and speaks its language, and draws the page.
import { connectHost } from "@openchamber/sdk";
import { applyHostReady } from "@openchamber/sdk/ui";
import { render } from "@solidjs/web";

import { Inspector } from "./inspector.tsx";
import { followHostLocale } from "./locale.ts";

const root = document.querySelector<HTMLElement>("#root");
if (!root) throw new Error("Missing inspector root");
const host = connectHost();
followHostLocale(host);
host.onReady((context) => applyHostReady(context, document.documentElement));
render(() => <Inspector host={host} />, root);
