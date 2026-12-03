import { BrowserWindow, Menu, type MenuItemConstructorOptions } from "electron";
import { type MenuChannel, openSettingsChannel, zoomStepChannel } from "#bridge/channel.ts";
import type { ZoomStep } from "#bridge/zoom.ts";
import { type Platform, platform } from "#main/platform.ts";

function commandItem(
  label: string,
  accelerator: string,
  channel: MenuChannel,
  payload?: unknown,
): MenuItemConstructorOptions {
  return {
    label,
    accelerator,
    click: () => BrowserWindow.getFocusedWindow()?.webContents.send(channel, payload),
  };
}

function zoomItem(label: string, accelerator: string, step: ZoomStep) {
  return commandItem(label, accelerator, zoomStepChannel, step);
}

const settingsItem = commandItem("Settings…", "CommandOrControl+,", openSettingsChannel);

const appMenus: MenuItemConstructorOptions[] = [
  {
    role: "appMenu",
    submenu: [
      { role: "about" },
      { type: "separator" },
      settingsItem,
      { type: "separator" },
      { role: "services" },
      { type: "separator" },
      { role: "hide" },
      { role: "hideOthers" },
      { role: "unhide" },
      { type: "separator" },
      { role: "quit" },
    ],
  },
  { role: "fileMenu" },
];

const fileMenus: MenuItemConstructorOptions[] = [
  { label: "File", submenu: [settingsItem, { type: "separator" }, { role: "quit" }] },
];

const leadingMenus: Record<Platform, MenuItemConstructorOptions[]> = {
  mac: appMenus,
  windows: fileMenus,
  linux: fileMenus,
};

export function installMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...leadingMenus[platform],
      { role: "editMenu" },
      {
        label: "View",
        submenu: [
          { role: "reload" },
          { role: "forceReload" },
          { role: "toggleDevTools" },
          { type: "separator" },
          zoomItem("Actual Size", "CommandOrControl+0", "reset"),
          zoomItem("Zoom In", "CommandOrControl+=", "in"),
          { ...zoomItem("Zoom In", "CommandOrControl+Plus", "in"), visible: false },
          zoomItem("Zoom Out", "CommandOrControl+-", "out"),
          { type: "separator" },
          { role: "togglefullscreen" },
        ],
      },
      { role: "windowMenu" },
    ]),
  );
}
