import path from "node:path";
import { app, BrowserWindow } from "electron";

const devServerUrl = app.isPackaged ? undefined : process.env.VITE_DEV_SERVER_URL;

export async function createWindow() {
  const window = new BrowserWindow({
    width: 1024,
    height: 768,
    show: false,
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
