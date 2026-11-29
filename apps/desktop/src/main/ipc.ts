import { Greeter } from "@jaquelene/core/greeter";
import { Effect } from "effect";
import { ipcMain } from "electron";
import { runtime } from "#main/runtime.ts";
import { greetChannel } from "#shared/bridge.ts";

const greet = Effect.gen(function* () {
  const greeter = yield* Greeter;
  return yield* greeter.greet;
});

export function registerIpc() {
  ipcMain.handle(greetChannel, () => runtime.runPromise(greet));
}
