import type { BrowserWindow, IpcMainEvent } from "electron";
import { platformChannel } from "#bridge/channel.ts";

type Platform = "mac" | "windows" | "linux";

const platforms: Partial<Record<string, Platform>> = { darwin: "mac", win32: "windows" };

export const platform = platforms[process.platform] ?? "linux";

export function byPlatform<T>(choices: Record<Platform, T>) {
  return choices[platform];
}

export function sharePlatform(window: BrowserWindow) {
  window.webContents.ipc.on(platformChannel, (event: IpcMainEvent) => {
    event.returnValue = platform;
  });
}
