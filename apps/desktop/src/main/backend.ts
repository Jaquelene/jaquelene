import { layerServerProtocol, type ServerPort } from "@jaquelene/port-rpc/server";
import { Effect, Layer } from "effect";
import { RpcServer } from "effect/rpc";
import { ipcMain, type IpcMainEvent } from "electron";
import { connectChannel } from "#bridge/channel.ts";
import { BackendRpcs } from "#bridge/rpc.ts";

function listen(accept: (port: ServerPort) => void) {
  const onConnect = ({ ports: [port] }: IpcMainEvent) => {
    if (port) accept(port);
  };
  return Effect.acquireRelease(
    Effect.sync(() => ipcMain.on(connectChannel, onConnect)),
    () => Effect.sync(() => ipcMain.off(connectChannel, onConnect)),
  );
}

const layerHandlers = BackendRpcs.toLayer({
  Greet: () => Effect.succeed("Hello world"),
});

export const layerBackend = RpcServer.layer(BackendRpcs, { disableFatalDefects: true }).pipe(
  Layer.provide(layerHandlers),
  Layer.provide(layerServerProtocol(listen)),
);
