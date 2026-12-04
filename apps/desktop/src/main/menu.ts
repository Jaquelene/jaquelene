import { BrowserWindow, Menu, type MenuItemConstructorOptions } from "electron";
import {
  commandPaletteChannel,
  type MenuChannel,
  settingsChannel,
  zoomStepChannel,
} from "#bridge/channel.ts";
import { type CommandPaletteMode, commandPaletteShortcuts } from "#bridge/command-palette.ts";
import { settingsShortcut } from "#bridge/shortcuts.ts";
import type { ZoomStep } from "#bridge/zoom.ts";
import { byPlatform } from "#main/platform.ts";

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

function toAccelerator({ key, command }: { key: string; command?: boolean }) {
  const upperKey = key.toUpperCase();
  return command ? `CommandOrControl+${upperKey}` : upperKey;
}

function paletteItem(label: string, mode: CommandPaletteMode) {
  return commandItem(
    label,
    toAccelerator(commandPaletteShortcuts[mode]),
    commandPaletteChannel,
    mode,
  );
}

const createItem = paletteItem("Create…", "create");

const settingsItem = commandItem("Settings…", toAccelerator(settingsShortcut), settingsChannel);

const macMenus: MenuItemConstructorOptions[] = [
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
  { label: "File", submenu: [createItem, { type: "separator" }, { role: "close" }] },
];

const fileMenus: MenuItemConstructorOptions[] = [
  {
    label: "File",
    submenu: [
      createItem,
      { type: "separator" },
      settingsItem,
      { type: "separator" },
      { role: "quit" },
    ],
  },
];

const leadingMenus = byPlatform({ mac: macMenus, windows: fileMenus, linux: fileMenus });

export function installMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...leadingMenus,
      { role: "editMenu" },
      {
        label: "View",
        submenu: [
          paletteItem("Search…", "search"),
          paletteItem("Go to Campaign…", "campaigns"),
          { type: "separator" },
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
