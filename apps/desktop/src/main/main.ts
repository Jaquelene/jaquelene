import path from "node:path";
import { ManagedRuntime } from "effect";
import { app, BrowserWindow, nativeTheme } from "electron";
import { layerBackend } from "#main/backend.ts";
import { updateWindowBackgrounds } from "#main/theme.ts";
import { createWindow } from "#main/window.ts";

if (!app.isPackaged && !app.commandLine.hasSwitch("user-data-dir")) {
  app.setPath("userData", path.join(app.getAppPath(), "../../.user-data"));
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

const backend = ManagedRuntime.make(layerBackend);

app.on("will-quit", (event) => {
  event.preventDefault();
  void backend.dispose().finally(() => app.exit());
});

void app.whenReady().then(async () => {
  await backend.context();
  nativeTheme.on("updated", updateWindowBackgrounds);
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
  return createWindow();
});
