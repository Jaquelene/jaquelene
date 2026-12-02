import { once } from "node:events";
import path from "node:path";
import { app, BrowserWindow, shell } from "electron";
import { readyChannel } from "#bridge/channel.ts";
import { platform, sharePlatform } from "#main/platform.ts";
import { getBackgroundColor } from "#main/theme.ts";
import { followZoom, minWindowSize, trafficLightPosition } from "#main/zoom.ts";

const readyTimeoutMs = 3000;
const devServerUrl = app.isPackaged ? undefined : process.env.VITE_DEV_SERVER_URL;

async function showWhenReady(window: BrowserWindow) {
  const signal = AbortSignal.timeout(readyTimeoutMs);
  await once(window.webContents.ipc, readyChannel, { signal }).catch(() => undefined);
  if (!window.isDestroyed()) window.show();
}

export async function createWindow() {
  const window = new BrowserWindow({
    name: "main",
    windowStatePersistence: true,
    width: 1280,
    height: 800,
    minWidth: minWindowSize.width,
    minHeight: minWindowSize.height,
    show: false,
    backgroundColor: getBackgroundColor(),
    ...(platform === "mac" && {
      titleBarStyle: "hidden",
      titleBarOverlay: true,
      trafficLightPosition,
    }),
    webPreferences: {
      preload: path.join(import.meta.dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  sharePlatform(window);
  void showWhenReady(window);
  followZoom(window);
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:\/\/|mailto:)/i.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event) => {
    if (event.url !== window.webContents.getURL()) event.preventDefault();
  });

  if (devServerUrl) {
    await window.loadURL(devServerUrl);
  } else {
    await window.loadFile(path.join(import.meta.dirname, "../dist/index.html"));
  }
}
