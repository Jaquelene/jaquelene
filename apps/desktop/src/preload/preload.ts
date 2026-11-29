import { ipcRenderer } from "electron";
import { connectChannel } from "#bridge/channel.ts";

window.addEventListener("message", (event) => {
  if (event.source !== window || event.data !== connectChannel) return;
  ipcRenderer.postMessage(connectChannel, null, [...event.ports]);
});
