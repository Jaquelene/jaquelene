import path from "node:path";
import { app, BrowserWindow, nativeTheme } from "electron";

const devServerUrl = app.isPackaged ? undefined : process.env.VITE_DEV_SERVER_URL;

export async function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 720,
    minHeight: 480,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#0d0e10" : "#f3f3f5",
    ...(process.platform === "darwin" && {
      titleBarStyle: "hidden",
      titleBarOverlay: true,
      trafficLightPosition: { x: 18, y: 23 },
    }),
    webPreferences: {
      preload: path.join(import.meta.dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.once("ready-to-show", () => window.show());

  if (devServerUrl) {
    await window.loadURL(devServerUrl);
  } else {
    await window.loadFile(path.join(import.meta.dirname, "../dist/index.html"));
  }
}
