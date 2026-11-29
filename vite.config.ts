import { defineConfig } from "vite-plus";
import type { OxlintOverride } from "vite-plus/lint";

const parentImports = {
  regex: "^\\.\\./",
  message: "Use a path alias.",
};

function forbidImports(modules: string[], message: string): OxlintOverride["rules"] {
  const regex = `^(${modules.join("|")})([/:]|$)`;
  return {
    "no-restricted-imports": ["error", { patterns: [parentImports, { regex, message }] }],
  };
}

export default defineConfig({
  fmt: {
    ignorePatterns: ["AGENTS.md"],
  },
  lint: {
    ignorePatterns: ["**/routeTree.gen.ts"],
    plugins: ["typescript", "oxc"],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: {
      "no-restricted-imports": ["error", { patterns: [parentImports] }],
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    overrides: [
      {
        files: ["apps/desktop/src/main/**"],
        rules: forbidImports(
          ["#preload", "#renderer", "@jaquelene/ui", "react", "react-dom"],
          "The main process cannot depend on the UI or preload.",
        ),
      },
      {
        files: ["apps/desktop/src/preload/**"],
        rules: forbidImports(
          ["#main", "#renderer", "@jaquelene", "effect", "react", "react-dom"],
          "Preload only bridges shared contracts.",
        ),
      },
      {
        files: ["apps/desktop/src/shared/**"],
        rules: forbidImports(
          [
            "#main",
            "#preload",
            "#renderer",
            "@jaquelene",
            "electron",
            "node",
            "react",
            "react-dom",
          ],
          "Shared contracts cannot depend on a process or backend.",
        ),
      },
      {
        files: ["apps/desktop/src/renderer/**"],
        rules: forbidImports(
          ["#main", "#preload", "@jaquelene/core", "electron", "node"],
          "The renderer reaches the backend through the bridge.",
        ),
      },
      {
        files: ["apps/desktop/src/renderer/**", "packages/ui/src/**"],
        plugins: ["typescript", "oxc", "react"],
        rules: {
          "react/rules-of-hooks": "error",
        },
      },
    ],
  },
});
