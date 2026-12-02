import { ipcRenderer, webFrame } from "electron";
import {
  connectChannel,
  menuChannels,
  readyChannel,
  themeChannel,
  zoomChannel,
} from "#bridge/channel.ts";

const theme: string = ipcRenderer.sendSync(themeChannel);

new MutationObserver((_records, observer) => {
  const root = document.querySelector("html");
  if (!root) return;
  root.dataset.theme = theme;
  observer.disconnect();
}).observe(document, { childList: true });

function setZoom(factor: unknown) {
  if (typeof factor !== "number" || !Number.isFinite(factor) || factor <= 0) return;
  webFrame.setZoomFactor(factor);
  ipcRenderer.send(zoomChannel, factor);
}

window.addEventListener("message", ({ source, data, ports }) => {
  if (source !== window) return;
  if (data === connectChannel) ipcRenderer.postMessage(connectChannel, null, [...ports]);
  if (data === readyChannel) ipcRenderer.send(readyChannel);
  if (data?.type === zoomChannel) setZoom(data.factor);
});

for (const channel of menuChannels) {
  ipcRenderer.on(channel, (_event, payload: unknown) => {
    window.postMessage({ type: channel, payload }, "*");
  });
}
