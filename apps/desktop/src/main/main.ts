import path from "node:path";
import { ManagedRuntime } from "effect";
import { app, BrowserWindow, dialog } from "electron";
import { layerBackend } from "#main/backend.ts";
import { registerImageScheme } from "#main/images/image-protocol.ts";
import { installMenu } from "#main/menu.ts";
import { platform } from "#main/platform.ts";
import { createWindow } from "#main/window.ts";

if (!app.isPackaged) {
  app.commandLine.appendSwitch("use-mock-keychain");
  if (!app.commandLine.hasSwitch("user-data-dir")) {
    app.setPath("userData", path.join(app.getAppPath(), "../../.user-data"));
  }
}

registerImageScheme();

app.on("window-all-closed", () => {
  if (platform !== "mac") app.quit();
});

const backend = ManagedRuntime.make(layerBackend);

app.on("will-quit", (event) => {
  event.preventDefault();
  void backend.dispose().finally(() => app.exit());
});

void app.whenReady().then(async () => {
  try {
    await backend.context();
  } catch {
    dialog.showErrorBox("Jaquelene couldn’t open", "Your saved data couldn’t be loaded.");
    app.quit();
    return;
  }
  installMenu();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });
  return createWindow();
});
