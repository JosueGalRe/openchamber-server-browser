// Every tool's configuration, run by Vite+ (`vp`): the formatter, the linter
// and the type check (`vp check`), the bundles (`vp build`) and the tests
// (`vp test`). What every extension shares is scripts/vite-base.ts.
import { defineConfig } from "vite-plus";

import {
  buildInOrder,
  bundle,
  fmt,
  lint,
  solidForFrames,
  staged,
  tests,
} from "./scripts/vite-base.ts";

// The bundles are committed beside what loads them (panel/*.html, the manifest's
// service entry), because a Git installation uses them as they are; a second
// build reproduces them byte for byte.
const BUNDLES = ["dock", "inspector", "service"];
const BUILT = ["panel/main.js", "panel/inspector.js", "service/**"];

const committed = (
  name: string,
  entry: string,
  format: "iife" | "esm",
  outDir: string,
  file: string,
) => ({ ...bundle(name, entry, format, file), outDir, emptyOutDir: false });

export default defineConfig({
  plugins: [solidForFrames()],
  environments: {
    // The frames: one classic IIFE each, because the sandboxed iframe cannot load ES modules.
    dock: {
      consumer: "client",
      build: committed("dock", "src/frames/dock-main.tsx", "iife", "panel", "main.js"),
    },
    inspector: {
      consumer: "client",
      build: committed(
        "inspector",
        "src/frames/inspector-main.tsx",
        "iife",
        "panel",
        "inspector.js",
      ),
    },
    // The service: ESM for the host's Node runtime, Node built-ins external and
    // its packages bundled, since a Git installation has no node_modules.
    service: {
      consumer: "server",
      resolve: { noExternal: true },
      build: {
        ...committed("service", "src/main.js", "esm", "service", "main.js"),
        target: "node22",
      },
    },
  },
  builder: buildInOrder(BUNDLES),
  lint: {
    ...lint,
    rules: {
      ...lint.rules,
      // The viewer menu's state, on the page's global object under a name no page uses.
      "no-underscore-dangle": ["warn", { allow: ["__openchamberMenu"] }],
    },
    ignorePatterns: [...lint.ignorePatterns, ...BUILT, ".panel-host/**", "artifacts/**"],
    overrides: [
      ...lint.overrides,
      // The service's tests are JavaScript, under test/.
      { files: ["test/**/*.js"], rules: { "unicorn/consistent-function-scoping": "off" } },
    ],
  },
  fmt: {
    ...fmt,
    ignorePatterns: [...fmt.ignorePatterns, ...BUILT, ".panel-host/**", "artifacts/**"],
  },
  test: {
    projects: [
      // The service's tests, against real Chrome where one is installed. Each
      // test's own clean-ups run in the order it registered them.
      {
        ...tests.unit,
        test: {
          ...tests.unit.test,
          include: ["test/**/*.test.js"],
          testTimeout: 120_000,
          hookTimeout: 60_000,
          sequence: { hooks: "list" },
        },
      },
      tests.ui,
    ],
  },
  staged,
});
