import { contextBridge, ipcRenderer } from "electron";
import { greetChannel, type Bridge } from "#shared/bridge.ts";

const bridge: Bridge = {
  greet: () => ipcRenderer.invoke(greetChannel),
};

contextBridge.exposeInMainWorld("jaquelene", bridge);
