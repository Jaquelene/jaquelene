import { layerServerProtocol, type ServerPort } from "@jaquelene/port-rpc/server";
import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcServer } from "effect/rpc";
import { ipcMain, type IpcMainEvent } from "electron";
import { connectChannel } from "#bridge/channel.ts";
import { BackendRpcs } from "#bridge/rpc.ts";
import { Changelog } from "#main/changelog/changelog.ts";
import { listen } from "#main/listen.ts";
import { layerLog } from "#main/log.ts";
import { OpenRouter } from "#main/providers/openrouter.ts";
import { setTheme } from "#main/theme.ts";
import { Updater } from "#main/updater.ts";

function listenForPorts(accept: (port: ServerPort) => void) {
  return listen(ipcMain, connectChannel, ({ ports: [port] }: IpcMainEvent) => {
    if (port) accept(port);
  });
}

const layerHandlers = BackendRpcs.toLayer(
  Effect.gen(function* () {
    const changelog = yield* Changelog;
    const openRouter = yield* OpenRouter;
    const updater = yield* Updater;
    return BackendRpcs.of({
      Greet: () => Effect.succeed("Hello world"),
      WatchOpenRouter: () => openRouter.changes,
      CheckOpenRouter: () => openRouter.check,
      ConnectOpenRouter: ({ key }) => openRouter.connect(key),
      DisconnectOpenRouter: () => openRouter.disconnect,
      SetOpenRouterZeroDataRetention: ({ enabled }) => openRouter.setZeroDataRetention(enabled),
      GetReleaseNotes: ({ from, to }) => changelog.getReleaseNotes(from, to),
      SetTheme: ({ theme }) => Effect.sync(() => setTheme(theme)),
      WatchUpdater: () => updater.state,
      CheckForUpdates: () => updater.check,
      DownloadUpdate: () => updater.download,
      InstallUpdate: () => updater.install,
    });
  }),
);

export const layerBackend = RpcServer.layer(BackendRpcs, { disableFatalDefects: true }).pipe(
  Layer.provide(layerHandlers),
  Layer.provide([Changelog.layer, OpenRouter.layer, Updater.layer]),
  Layer.provide(FetchHttpClient.layer),
  Layer.provide(layerServerProtocol(listenForPorts)),
  Layer.provide(layerLog),
);
