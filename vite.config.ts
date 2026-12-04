import { defineConfig } from "vite-plus";
import type { OxlintOverride } from "vite-plus/lint";

const restrictedImports = [
  { regex: "^\\.\\./", message: "Use a path alias." },
  { regex: "^@hugeicons-pro/[^/]+$", message: "Import each icon from its own path." },
];

interface Restrictions {
  patterns?: { group: string[]; message: string }[];
  paths?: { name: string; importNames: string[]; message: string }[];
}

function forbidImports(
  modules: string[],
  message: string,
  { patterns = [], paths = [] }: Restrictions = {},
): OxlintOverride["rules"] {
  const regex = `^(${modules.join("|")})([/:]|$)`;
  return {
    "no-restricted-imports": [
      "error",
      { patterns: [...restrictedImports, { regex, message }, ...patterns], paths },
    ],
  };
}

const mainModules = [
  "#preload",
  "#renderer",
  "@jaquelene/markdown",
  "@jaquelene/port-rpc/client",
  "@jaquelene/ui",
  "react",
  "react-dom",
];
const mainMessage = "The main process cannot depend on the UI or preload.";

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
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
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
        rules: forbidImports(mainModules, mainMessage, {
          paths: [
            {
              name: "effect/sql",
              importNames: ["SqlSchema"],
              message: "Use SqlSchema from #main/storage/sql-schema.ts.",
            },
          ],
        }),
      },
      {
        files: ["apps/desktop/src/main/storage/sql-schema.ts"],
        rules: forbidImports(mainModules, mainMessage),
      },
      {
        files: ["apps/desktop/src/preload/**"],
        rules: forbidImports(
          ["#main", "#renderer", "@jaquelene", "effect", "react", "react-dom"],
          "Preload only connects the renderer to the main process.",
          {
            patterns: [
              {
                group: ["#bridge/**", "!#bridge/channel.ts"],
                message: "Preload can only import the channel name from the bridge.",
              },
            ],
          },
        ),
      },
      {
        files: ["apps/desktop/src/bridge/**"],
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
          "Bridge contracts cannot depend on a process or package.",
        ),
      },
      {
        files: ["apps/desktop/src/renderer/**"],
        rules: forbidImports(
          ["#main", "#preload", "electron", "node"],
          "The renderer reaches the backend through the bridge.",
          {
            patterns: [
              {
                group: [
                  "@jaquelene/**",
                  "!@jaquelene/markdown",
                  "!@jaquelene/markdown/**",
                  "!@jaquelene/ui",
                  "!@jaquelene/ui/**",
                  "!@jaquelene/port-rpc/client",
                ],
                message:
                  "The renderer can only depend on the ui and markdown packages and the RPC client.",
              },
            ],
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
