// The dock's entry: it connects to the host, wears its theme and speaks its language, and draws the dock.
import { connectHost } from "@openchamber/sdk";
import { applyHostReady } from "@openchamber/sdk/ui";
import { render } from "@solidjs/web";

import { Dock } from "./dock.tsx";
import { followHostLocale } from "./locale.ts";

const root = document.querySelector<HTMLElement>("#root");
if (!root) throw new Error("Missing panel root");
const host = connectHost();
followHostLocale(host);
host.onReady((context) => applyHostReady(context, document.documentElement));
render(() => <Dock host={host} root={root} />, root);
