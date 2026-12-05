import { defineConfig } from "vite-plus";
import type { OxlintOverride } from "vite-plus/lint";

const restrictedImports = [
  { regex: "^\\.\\./", message: "Use a path alias." },
  { regex: "^@hugeicons-pro/[^/]+$", message: "Import each icon from its own path." },
];

function forbidImports(
  modules: string[],
  message: string,
  ...patterns: { group: string[]; importNames?: string[]; message: string }[]
): OxlintOverride["rules"] {
  const regex = `^(${modules.join("|")})([/:]|$)`;
  return {
    "no-restricted-imports": [
      "error",
      { patterns: [...restrictedImports, { regex, message }, ...patterns] },
    ],
  };
}

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    ignorePatterns: ["AGENTS.md", "CHANGELOG.md"],
    experimentalSortImports: { newlinesBetween: false },
  },
  lint: {
    ignorePatterns: ["**/routeTree.gen.ts"],
    plugins: ["typescript", "oxc"],
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "jaquelene", specifier: "./lint/plugin.js" },
    ],
    rules: {
      "no-restricted-imports": ["error", { patterns: restrictedImports }],
      "vite-plus/prefer-vite-plus-imports": "error",
      "sort-imports": ["error", { ignoreCase: true, ignoreDeclarationSort: true }],
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    overrides: [
      {
        files: ["apps/desktop/src/main/**"],
        rules: {
          ...forbidImports(
            [
              "#preload",
              "#renderer",
              "@jaquelene/port-rpc/client",
              "@jaquelene/ui",
              "react",
              "react-dom",
            ],
            "The main process cannot depend on the UI or preload.",
            {
              group: [
                "@jaquelene/markdown",
                "@jaquelene/markdown/*",
                "!@jaquelene/markdown/plain-text",
              ],
              message: "The main process can only use plain text from the markdown package.",
            },
            {
              group: ["effect/sql"],
              importNames: ["SqlSchema"],
              message: "Decode rows with decodeRows from #main/storage/decode-rows.ts.",
            },
          ),
          "jaquelene/no-typed-sql": "error",
        },
      },
      {
        files: ["apps/desktop/src/preload/**"],
        rules: forbidImports(
          ["#main", "#renderer", "@jaquelene", "effect", "react", "react-dom"],
          "Preload only connects the renderer to the main process.",
          {
            group: ["#bridge/**", "!#bridge/channel.ts"],
            message: "Preload can only import the channel name from the bridge.",
          },
        ),
      },
      {
        files: ["apps/desktop/src/bridge/**"],
        rules: forbidImports(
          ["#main", "#preload", "#renderer", "electron", "node", "react", "react-dom"],
          "Bridge contracts cannot depend on a process.",
          {
            group: ["@jaquelene/**", "!@jaquelene/settings"],
            message: "Bridge contracts can only depend on the settings package.",
          },
        ),
      },
      {
        files: ["apps/desktop/src/renderer/**"],
        rules: forbidImports(
          ["#main", "#preload", "electron", "node"],
          "The renderer reaches the backend through the bridge.",
          {
            group: [
              "@jaquelene/**",
              "!@jaquelene/markdown",
              "!@jaquelene/markdown/**",
              "!@jaquelene/ui",
              "!@jaquelene/ui/**",
              "!@jaquelene/port-rpc/client",
              "!@jaquelene/imaging/formats",
              "!@jaquelene/settings",
            ],
            message:
              "The renderer can only depend on the ui, markdown and settings packages, the RPC client and image formats.",
          },
        ),
      },
      {
        files: ["apps/desktop/src/renderer/**", "packages/markdown/src/**", "packages/ui/src/**"],
        plugins: ["react"],
        rules: {
          "react/incompatible-library": "off",
          "react/rules-of-hooks": "error",
        },
      },
    ],
  },
});
