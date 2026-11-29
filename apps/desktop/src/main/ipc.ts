import { Greeter } from "@jaquelene/greeter";
import { Effect } from "effect";
import { ipcMain } from "electron";
import { runtime } from "#main/runtime.ts";
import { greetChannel } from "#bridge/contract.ts";

const greet = Effect.gen(function* () {
  const greeter = yield* Greeter;
  return yield* greeter.greet;
});

export function registerIpc() {
  ipcMain.handle(greetChannel, () => runtime.runPromise(greet));
}
