import { layerServerProtocol, type ServerPort } from "@jaquelene/port-rpc/server";
import { Effect, Layer } from "effect";
import { RpcServer } from "effect/rpc";
import { ipcMain, type IpcMainEvent } from "electron";
import { connectChannel } from "#bridge/channel.ts";
import { BackendRpcs } from "#bridge/rpc.ts";
import { layerLog } from "#main/log.ts";
import { Updater } from "#main/updater.ts";

function listen(accept: (port: ServerPort) => void) {
  const onConnect = ({ ports: [port] }: IpcMainEvent) => {
    if (port) accept(port);
  };
  return Effect.acquireRelease(
    Effect.sync(() => ipcMain.on(connectChannel, onConnect)),
    () => Effect.sync(() => ipcMain.off(connectChannel, onConnect)),
  );
}

const layerHandlers = BackendRpcs.toLayer(
  Effect.gen(function* () {
    const updater = yield* Updater;

    return {
      Greet: () => Effect.succeed("Hello world"),
      WatchUpdates: () => updater.updates,
      CheckForUpdates: () => updater.check,
      DownloadUpdate: () => updater.download,
      InstallUpdate: () => updater.install,
    };
  }),
);

export const layerBackend = RpcServer.layer(BackendRpcs, { disableFatalDefects: true }).pipe(
  Layer.provide(layerHandlers),
  Layer.provide(Updater.layer),
  Layer.provide(layerServerProtocol(listen)),
  Layer.provide(layerLog),
);
