import { layerServerProtocol, type ServerPort } from "@jaquelene/port-rpc/server";
import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcServer } from "effect/rpc";
import { ipcMain, type IpcMainEvent } from "electron";
import { connectChannel } from "#bridge/channel.ts";
import { BackendRpcs } from "#bridge/rpc.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { OpenRouter } from "#main/providers/openrouter/openrouter.ts";
import { layerChatProviders, watchProviders } from "#main/providers/providers.ts";
import { layerDatabase } from "#main/storage/database.ts";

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
    const chatProviders = yield* ChatProviders;
    const chats = yield* Chats;
    return BackendRpcs.of({
      WatchOpenRouter: () => openRouter.changes,
      CheckOpenRouter: () => openRouter.check,
      ConnectOpenRouter: ({ key }) => openRouter.connect(key),
      DisconnectOpenRouter: () => openRouter.disconnect,
      SetOpenRouterZeroDataRetention: ({ enabled }) => openRouter.setZeroDataRetention(enabled),
      WatchProviders: () => watchProviders(chatProviders),
      WatchChats: () => chats.changes,
      WatchChat: ({ chatId }) => chats.watch(chatId),
      StartChat: (message) => chats.start(message),
      SendMessage: ({ chatId, ...message }) => chats.send(chatId, message),
      StopReply: ({ chatId }) => chats.stop(chatId),
    });
  }),
);

export const layerBackend = RpcServer.layer(BackendRpcs, { disableFatalDefects: true }).pipe(
  Layer.provide(layerHandlers),
  Layer.provide(Chats.layer),
  Layer.provide(ChatStore.layer),
  Layer.provide(layerDatabase),
  Layer.provide(layerChatProviders),
  Layer.provide(OpenRouter.layer),
  Layer.provide(FetchHttpClient.layer),
  Layer.provide(layerServerProtocol(listen)),
);
