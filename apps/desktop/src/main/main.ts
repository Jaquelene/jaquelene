import path from "node:path";
import { ManagedRuntime } from "effect";
import { app, BrowserWindow } from "electron";
import { layerBackend } from "#main/backend.ts";
import { createWindow } from "#main/window.ts";

if (!app.isPackaged && !app.commandLine.hasSwitch("user-data-dir")) {
  app.setPath("userData", path.join(app.getAppPath(), "../../.user-data"));
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

const backend = ManagedRuntime.make(layerBackend);
let backendStopped = false;

app.on("will-quit", (event) => {
  if (backendStopped) return;
  event.preventDefault();
  void backend.dispose().finally(() => {
    backendStopped = true;
    setImmediate(() => app.quit());
  });
});

void app.whenReady().then(async () => {
  await backend.context();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
  return createWindow();
});
