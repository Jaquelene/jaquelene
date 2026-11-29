import path from "node:path";
import { app, BrowserWindow, nativeTheme, shell } from "electron";

const devServerUrl = app.isPackaged ? undefined : process.env.VITE_DEV_SERVER_URL;

function backgroundColor() {
  return nativeTheme.shouldUseDarkColors ? "#0d0e10" : "#f3f3f5";
}

export async function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 720,
    minHeight: 480,
    show: false,
    backgroundColor: backgroundColor(),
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

  const syncBackgroundColor = () => window.setBackgroundColor(backgroundColor());
  nativeTheme.on("updated", syncBackgroundColor);
  window.once("closed", () => nativeTheme.off("updated", syncBackgroundColor));
  window.once("ready-to-show", () => window.show());
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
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
