import { Effect } from "effect";
import { ipcMain } from "electron";
import { greetChannel } from "#bridge/contract.ts";

export function registerIpc() {
  ipcMain.handle(greetChannel, () => Effect.runPromise(Effect.succeed("Hello world")));
}
