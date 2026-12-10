// Shared word for word with the maintainer's other extensions, which get any change made here too.
// What every extension's vite.config.ts shares: the bundles' helpers and the
// formatter's, linter's, tests' and pre-commit hook's settings. A repository
// spreads them and adds its own (`lint: { ...lint, ignorePatterns: [...] }`).
import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import solid from "@solidjs/vite-plugin";
import type { Plugin, TestProjectInlineConfiguration, UserConfig } from "vite-plus";

/** One entry built to `dist/<name>/<file>`, in `format`. */
export const bundle = (name: string, entry: string, format: "iife" | "esm", file = "main.js") => ({
  outDir: `dist/${name}`,
  emptyOutDir: true,
  copyPublicDir: false,
  // One chunk by design, so a frame's may pass Vite's 500 KB warning.
  chunkSizeWarningLimit: 1000,
  rolldownOptions: { input: entry, output: { format, entryFileNames: file } },
});

// Solid's compiler serves the frames only: on the server environments it adds
// an export of its own, and OpenCode's plugin must export nothing but its definition.
export const solidForFrames = (): Plugin[] =>
  solid().map((plugin) => ({
    ...plugin,
    applyToEnvironment: (environment) => environment.config.consumer === "client",
  }));

/** Copies, once an environment is written, the files `files[<environment>]` lists (from → to). */
export const copyStaticFiles = (files: Record<string, Record<string, string>>): Plugin => ({
  name: "copy-static-files",
  // `vp build --watch` rebuilds, and copies again, when one of them changes too.
  buildStart() {
    for (const from of Object.keys(files[this.environment.name] ?? {})) this.addWatchFile(from);
  },
  async writeBundle() {
    for (const [from, to] of Object.entries(files[this.environment.name] ?? {})) {
      await mkdir(dirname(to), { recursive: true });
      await copyFile(from, to);
    }
  },
});

/**
 * The package.json beside the OpenCode plugin's `file` in dist/plugin, through
 * which OpenChamber and OpenCode find its entry: `exports` beside a `name`;
 * neither reads `main`.
 */
export const pluginPackage = (name: string, version: string, file: string): Plugin => ({
  name: "plugin-package",
  applyToEnvironment: (environment) => environment.name === "plugin",
  async writeBundle() {
    const exports = { ".": `./${file}`, "./server": `./${file}` };
    const manifest = { name, version, private: true, type: "module", exports };
    await writeFile("dist/plugin/package.json", `${JSON.stringify(manifest, null, 2)}\n`);
  },
});

/** `builder`: `vp build` builds these environments one after another, in this order. */
export const buildInOrder = (names: readonly string[]): NonNullable<UserConfig["builder"]> => ({
  buildApp: async (builder) => {
    for (const name of names) {
      const environment = builder.environments[name];
      if (environment) await builder.build(environment);
    }
  },
});

export const lint = {
  plugins: ["typescript", "unicorn", "oxc", "import", "vitest"],
  categories: { correctness: "error", suspicious: "warn" },
  // Type-aware, which runs the type check too (TypeScript 7 through
  // tsgolint); a warning fails like an error.
  options: { typeAware: true, typeCheck: true, denyWarnings: true },
  rules: {
    "no-console": "off",
    "import/no-cycle": "error",
    // Parsed JSON is asserted to the type its guard checked, by design.
    "typescript/no-unsafe-type-assertion": "off",
    // An exhaustive switch returns in every case; TypeScript checks that.
    "typescript/consistent-return": "off",
  },
  ignorePatterns: ["dist/**"],
  overrides: [
    {
      files: ["**/*.test.ts", "**/*.test.tsx", "**/test-*.ts", "**/test-*.tsx"],
      rules: { "unicorn/consistent-function-scoping": "off" },
    },
  ],
} satisfies UserConfig["lint"];

export const fmt = {
  printWidth: 100,
  ignorePatterns: ["dist/**", "pnpm-lock.yaml"],
} satisfies UserConfig["fmt"];

// Neither project takes the bundles' plugins: Solid's would make the unit
// tests' environment a DOM.
export const tests = {
  /** In Node: `*.test.ts` under src/ and scripts/. */
  unit: {
    extends: false,
    test: { name: "unit", include: ["src/**/*.test.ts", "scripts/**/*.test.ts"] },
  },
  /**
   * The frames drawn in happy-dom: `*.test.tsx`. Solid's plugin resolves
   * Solid's development build there, which reports a write or a read in the wrong place.
   */
  ui: {
    extends: false,
    plugins: [solid()],
    test: { name: "ui", include: ["src/**/*.test.tsx"], environment: "happy-dom" },
  },
} satisfies Record<string, TestProjectInlineConfiguration>;

// The pre-commit hook (.vite-hooks/pre-commit) formats what is staged.
export const staged = {
  "*": "vp fmt --no-error-on-unmatched-pattern",
} satisfies UserConfig["staged"];
