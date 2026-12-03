import type { BrowserWindow, BrowserWindowConstructorOptions } from "electron";
import { type Platform, platform } from "#main/platform.ts";

interface WindowFrame {
  options: BrowserWindowConstructorOptions;
  followZoom?: (window: BrowserWindow, factor: number) => void;
}

const trafficLightPosition = { x: 18, y: 23 };
const headerCenterY = 30;

const hiddenTitleBar: WindowFrame = {
  options: { titleBarStyle: "hidden", titleBarOverlay: true, trafficLightPosition },
  followZoom: (window, factor) =>
    window.setWindowButtonPosition({
      x: trafficLightPosition.x,
      y: trafficLightPosition.y + Math.round(headerCenterY * (factor - 1)),
    }),
};

const nativeFrame: WindowFrame = { options: {} };

const windowFrames: Record<Platform, WindowFrame> = {
  mac: hiddenTitleBar,
  windows: nativeFrame,
  linux: nativeFrame,
};

export const windowFrame = windowFrames[platform];
