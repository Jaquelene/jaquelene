import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import type { ElectronOptions } from "vite-plugin-electron";
import electron from "vite-plugin-electron/simple";
import { defineConfig, lazyPlugins } from "vite-plus";

const host = "127.0.0.1";

const launch: ElectronOptions["onstart"] = async ({ startup }) => {
  await startup(["."], {
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: process.env.VITE_DEV_SERVER_URL?.replace("localhost", host),
    },
  });
};

export default defineConfig({
  base: "./",
  server: { host, port: 6173 },
  plugins: lazyPlugins(() => [
    tanstackRouter(),
    react({ compiler: true }),
    tailwindcss(),
    electron({
      main: {
        entry: "src/main/main.ts",
        onstart: launch,
        vite: {
          build: {
            rolldownOptions: { external: ["sharp"] },
          },
        },
      },
      preload: {
        input: "src/preload/preload.ts",
        onstart: launch,
        vite: {
          build: {
            rolldownOptions: {
              output: { entryFileNames: "[name].cjs" },
            },
          },
        },
      },
    }),
  ]),
});
