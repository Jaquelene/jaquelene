import path from "node:path";
import { app, BrowserWindow } from "electron";
import { registerIpc } from "#main/ipc.ts";
import { createWindow } from "#main/window.ts";

if (!app.isPackaged && !app.commandLine.hasSwitch("user-data-dir")) {
  app.setPath("userData", path.join(app.getAppPath(), "../../.user-data"));
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

registerIpc();

void app.whenReady().then(() => {
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
  return createWindow();
});
