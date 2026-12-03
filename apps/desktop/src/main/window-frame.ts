import type { BrowserWindow, BrowserWindowConstructorOptions } from "electron";
import { byPlatform } from "#main/platform.ts";

interface WindowFrame {
  options: BrowserWindowConstructorOptions;
  positionButtons?: (window: BrowserWindow, zoomFactor: number) => void;
}

const trafficLightPosition = { x: 18, y: 23 };
const headerCenterY = 30;

const hiddenTitleBar: WindowFrame = {
  options: { titleBarStyle: "hidden", titleBarOverlay: true, trafficLightPosition },
  positionButtons: (window, zoomFactor) =>
    window.setWindowButtonPosition({
      x: trafficLightPosition.x,
      y: trafficLightPosition.y + Math.round(headerCenterY * (zoomFactor - 1)),
    }),
};

const nativeFrame: WindowFrame = { options: {} };

export const windowFrame = byPlatform({
  mac: hiddenTitleBar,
  windows: nativeFrame,
  linux: nativeFrame,
});
