import { ipcRenderer } from "electron";
import { connectChannel, readyChannel, themeChannel } from "#bridge/channel.ts";

const theme: string = ipcRenderer.sendSync(themeChannel);

new MutationObserver((_records, observer) => {
  const root = document.querySelector("html");
  if (!root) return;
  root.dataset.theme = theme;
  observer.disconnect();
}).observe(document, { childList: true });

window.addEventListener("message", ({ source, data, ports }) => {
  if (source !== window) return;
  if (data === connectChannel) ipcRenderer.postMessage(connectChannel, null, [...ports]);
  if (data === readyChannel) ipcRenderer.send(readyChannel);
});
