import { layerServerProtocol, type ServerPort } from "@jaquelene/port-rpc/server";
import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcServer } from "effect/rpc";
import { ipcMain, type IpcMainEvent } from "electron";
import { connectChannel } from "#bridge/channel.ts";
import { BackendRpcs } from "#bridge/rpc.ts";
import { OpenRouter } from "#main/providers/openrouter.ts";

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
    const openRouter = yield* OpenRouter;
    return BackendRpcs.of({
      Greet: () => Effect.succeed("Hello world"),
      WatchOpenRouter: () => openRouter.changes,
      CheckOpenRouter: () => openRouter.check,
      ConnectOpenRouter: ({ key }) => openRouter.connect(key),
      DisconnectOpenRouter: () => openRouter.disconnect,
      SetOpenRouterZeroDataRetention: ({ enabled }) => openRouter.setZeroDataRetention(enabled),
    });
  }),
);

export const layerBackend = RpcServer.layer(BackendRpcs, { disableFatalDefects: true }).pipe(
  Layer.provide(layerHandlers),
  Layer.provide(OpenRouter.layer),
  Layer.provide(FetchHttpClient.layer),
  Layer.provide(layerServerProtocol(listen)),
);
