import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm } from "node:fs/promises";
execFileSync("pnpm", ["exec", "vp", "build"], { stdio: "inherit" });
// Refuses what OpenChamber would refuse at install: the manifest, unbuilt pages, an unbundled service.
execFileSync("pnpm", ["exec", "openchamber-guest-check", "."], { stdio: "inherit" });
const { version } = JSON.parse(await readFile("package.json", "utf8"));
await mkdir("artifacts", { recursive: true });
const output = `artifacts/openchamber-server-browser-${version}.zip`;
await rm(output, { force: true });
execFileSync(
  "zip",
  [
    "-j",
    output,
    "package.json",
    "README.md",
    "LICENSE",
    "NOTICE",
    "THIRD_PARTY_LICENSES",
    "config.example.json",
  ],
  { stdio: "inherit" },
);
execFileSync(
  "zip",
  [
    output,
    "service/main.js",
    "panel/index.html",
    "panel/main.js",
    "panel/inspector.html",
    "panel/inspector.js",
  ],
  { stdio: "inherit" },
);
// The README links to these.
execFileSync("zip", ["-r", output, "docs"], { stdio: "inherit" });
console.log(output);
