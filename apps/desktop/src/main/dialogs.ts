import { BrowserWindow, dialog } from "electron";

export function showOpenDialog(options: Electron.OpenDialogOptions) {
  const window = BrowserWindow.getFocusedWindow();
  return window ? dialog.showOpenDialog(window, options) : dialog.showOpenDialog(options);
}

export function showSaveDialog(options: Electron.SaveDialogOptions) {
  const window = BrowserWindow.getFocusedWindow();
  return window ? dialog.showSaveDialog(window, options) : dialog.showSaveDialog(options);
}
