import { contextBridge, ipcRenderer } from "electron";
import { greetChannel, type Bridge } from "#bridge/contract.ts";

const bridge: Bridge = {
  greet: () => ipcRenderer.invoke(greetChannel),
};

contextBridge.exposeInMainWorld("jaquelene", bridge);
