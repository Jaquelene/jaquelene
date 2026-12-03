import { type BrowserWindow, type Rectangle, screen, type Size } from "electron";
import { zoomChannel } from "#bridge/channel.ts";
import { platform } from "#main/platform.ts";

export const minWindowSize = { width: 720, height: 480 };
export const trafficLightPosition = { x: 18, y: 23 };
const headerCenterY = 30;

function trafficLightsAt(factor: number) {
  return {
    x: trafficLightPosition.x,
    y: trafficLightPosition.y + Math.round(headerCenterY * (factor - 1)),
  };
}

function minimumSize(factor: number, workArea: Size): Size {
  const scale = Math.max(factor, 1);
  return {
    width: Math.min(workArea.width, Math.ceil(minWindowSize.width * scale)),
    height: Math.min(workArea.height, Math.ceil(minWindowSize.height * scale)),
  };
}

function growWithin(workArea: Rectangle, bounds: Rectangle, minimum: Size): Rectangle {
  const width = Math.max(bounds.width, minimum.width);
  const height = Math.max(bounds.height, minimum.height);
  return {
    x: Math.max(workArea.x, Math.min(bounds.x, workArea.x + workArea.width - width)),
    y: Math.max(workArea.y, Math.min(bounds.y, workArea.y + workArea.height - height)),
    width,
    height,
  };
}

export function followZoom(window: BrowserWindow) {
  let factor = 1;

  function limitSize() {
    if (window.isFullScreen()) return;
    const bounds = window.getBounds();
    const { workArea } = screen.getDisplayMatching(bounds);
    const minimum = minimumSize(factor, workArea);
    window.setMinimumSize(minimum.width, minimum.height);
    return { bounds, workArea, minimum };
  }

  function applyZoom() {
    const limits = limitSize();
    if (!limits) return;
    const { bounds, workArea, minimum } = limits;
    if (bounds.width < minimum.width || bounds.height < minimum.height) {
      window.setBounds(growWithin(workArea, bounds, minimum));
    }
    if (platform === "mac") window.setWindowButtonPosition(trafficLightsAt(factor));
  }

  window.webContents.ipc.on(zoomChannel, (_event, next: number) => {
    factor = next;
    applyZoom();
  });
  window.on("leave-full-screen", applyZoom);
  window.on("move", limitSize);
  screen.on("display-metrics-changed", limitSize);
  window.once("closed", () => screen.off("display-metrics-changed", limitSize));
}
