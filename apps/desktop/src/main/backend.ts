import { NodeChildProcessSpawner, NodeFileSystem, NodePath } from "@effect/platform-node-shared";
import { layerServerProtocol, type ServerPort } from "@jaquelene/port-rpc/server";
import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcServer } from "effect/rpc";
import { SqlClient } from "effect/sql";
import { ipcMain, type IpcMainEvent } from "electron";
import { connectChannel } from "#bridge/channel.ts";
import { BackendRpcs } from "#bridge/rpc.ts";
import { makeAgentContexts } from "#main/agent/agent-contexts.ts";
import { AgentStore } from "#main/agent/agent-store.ts";
import { AgentToolServer } from "#main/agent/agent-tool-server.ts";
import { layerAgentToolHandlers } from "#main/agent/agent-toolkit.ts";
import { Agent } from "#main/agent/agent.ts";
import { layerAssetProtocol } from "#main/assets/asset-protocol.ts";
import { findAssetUsage } from "#main/assets/asset-usage.ts";
import { Assets } from "#main/assets/assets.ts";
import { copyAsset, saveAsset } from "#main/assets/export-assets.ts";
import { importAssets } from "#main/assets/import-assets.ts";
import { makeCampaignContexts } from "#main/campaigns/campaign-contexts.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { Campaigns } from "#main/campaigns/campaigns.ts";
import { Changelog } from "#main/changelog/changelog.ts";
import { ChatContexts } from "#main/chats/chat-contexts.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { DraftStore } from "#main/chats/draft-store.ts";
import { CompactionSettingsStore } from "#main/compaction/compaction-settings.ts";
import { CompactionStore } from "#main/compaction/compaction-store.ts";
import { Compactor } from "#main/compaction/compactor.ts";
import { diskTraces, showDiskTrace } from "#main/disk/disk-traces.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { listen } from "#main/listen.ts";
import { layerLog } from "#main/log.ts";
import { NarratorStore } from "#main/narrators/narrator-store.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { OpenRouter } from "#main/providers/openrouter/openrouter.ts";
import { layerChatProviders, watchProviders } from "#main/providers/providers.ts";
import { RecallSettingsStore } from "#main/recall/recall-settings.ts";
import { Recaller } from "#main/recall/recaller.ts";
import { Statistics } from "#main/statistics/statistics.ts";
import { layerDatabase } from "#main/storage/database.ts";
import { Theme } from "#main/theme.ts";
import { Approvals } from "#main/tools/approvals.ts";
import { Updater } from "#main/updater.ts";
import { UsageStore } from "#main/usage/usage-store.ts";

const layerChildProcesses = NodeChildProcessSpawner.layer.pipe(
  Layer.provide([NodeFileSystem.layer, NodePath.layer]),
);

const layerChatContexts = Layer.effect(ChatContexts)(
  Effect.all({ campaign: makeCampaignContexts, agent: makeAgentContexts }),
);

function listenForPorts(accept: (port: ServerPort) => void) {
  return listen(ipcMain, connectChannel, ({ ports: [port] }: IpcMainEvent) => {
    if (port) accept(port);
  });
}

const layerHandlers = BackendRpcs.toLayer(
  Effect.gen(function* () {
    const agent = yield* Agent;
    const approvals = yield* Approvals;
    const assets = yield* Assets;
    const sql = yield* SqlClient.SqlClient;
    const campaigns = yield* Campaigns;
    const campaignStore = yield* CampaignStore;
    const changelog = yield* Changelog;
    const draftStore = yield* DraftStore;
    const documentStore = yield* DocumentStore;
    const narratorStore = yield* NarratorStore;
    const openRouter = yield* OpenRouter;
    const chatProviders = yield* ChatProviders;
    const chats = yield* Chats;
    const compactionSettings = yield* CompactionSettingsStore;
    const compactionStore = yield* CompactionStore;
    const compactor = yield* Compactor;
    const recallSettings = yield* RecallSettingsStore;
    const statistics = yield* Statistics;
    const theme = yield* Theme;
    const updater = yield* Updater;
    const usageStore = yield* UsageStore;
    return BackendRpcs.of({
      WatchOpenRouter: () => openRouter.changes,
      CheckOpenRouter: () => openRouter.check,
      ConnectOpenRouter: ({ key }) => openRouter.connect(key),
      DisconnectOpenRouter: () => openRouter.disconnect,
      SetOpenRouterZeroDataRetention: ({ enabled }) => openRouter.setZeroDataRetention(enabled),
      WatchProviders: () => watchProviders(chatProviders),
      GetCampaignSetups: () => campaignStore.setups,
      SendAgentMessage: ({ chatId, ...message }) => agent.send(chatId, message),
      WatchAgentThreads: ({ context }) => agent.threads(context),
      WatchApprovals: () => approvals.changes,
      AnswerApproval: ({ id, allow }) => approvals.answer(id, allow),
      WatchAppliedChanges: () => approvals.applied,
      WatchAccessLevel: () => approvals.levels,
      SetAccessLevel: ({ level }) => approvals.setLevel(level),
      WatchAssets: () => assets.changes,
      AddAsset: ({ bytes, name }) => assets.add(bytes, name),
      ImportAssets: () => Effect.provideService(importAssets, Assets, assets),
      SaveAsset: (asset) => Effect.provideService(saveAsset(asset), Assets, assets),
      CopyAsset: ({ id }) => Effect.provideService(copyAsset(id), Assets, assets),
      GetAssetUsage: () => Effect.provideService(findAssetUsage, SqlClient.SqlClient, sql),
      RenameAsset: ({ assetId, name }) => assets.rename(assetId, name),
      DeleteAssets: ({ assetIds }) =>
        Effect.andThen(campaignStore.removeCovers(assetIds), assets.delete(assetIds)),
      StartCampaign: ({ title, ...setup }) => campaigns.start(title, setup),
      WatchCampaignCovers: () => campaignStore.covers,
      SetCampaignCover: ({ chatId, assetId }) => campaignStore.setCover(chatId, assetId),
      WatchCampaignDocuments: ({ chatId }) => campaignStore.documentChanges(chatId),
      GetCampaignDocument: ({ chatId, id }) => campaignStore.getDocument(chatId, id),
      SaveCampaignDocument: ({ chatId, ...document }) =>
        campaignStore.saveDocument(chatId, document),
      AddCampaignDocument: ({ chatId, id }) => campaigns.addDocument(chatId, id),
      WatchCampaignNarrator: ({ chatId }) => campaignStore.narratorChanges(chatId),
      SetCampaignNarrator: ({ chatId, narratorId }) =>
        campaignStore.setNarrator(chatId, narratorId),
      WatchNarrators: () => narratorStore.changes,
      SaveNarrator: (narrator) => narratorStore.save(narrator),
      DeleteNarrator: ({ id }) => narratorStore.delete(id),
      WatchChats: ({ kind }) => chats.changes(kind),
      WatchChat: ({ chatId }) => chats.watch(chatId),
      SendMessage: ({ chatId, ...message }) => chats.send(chatId, message),
      EditMessage: ({ chatId, messageId, text }) => chats.edit(chatId, messageId, text),
      DeleteMessages: ({ chatId, firstId, lastId }) =>
        chats.deleteMessages(chatId, firstId, lastId),
      RegenerateReply: ({ chatId, choice }) => chats.regenerate(chatId, choice),
      SelectVersion: ({ chatId, messageId }) => chats.selectVersion(chatId, messageId),
      GetDraft: ({ chatId }) => draftStore.get(chatId),
      SaveDraft: ({ chatId, text }) => draftStore.save(chatId, text),
      StopReply: ({ chatId }) => chats.stop(chatId),
      DeleteChats: ({ chatIds }) => chats.delete(chatIds),
      WatchCompactionSettings: () => compactionSettings.changes,
      SetCompactionSettings: ({ settings }) => compactionSettings.set(settings),
      GetCompactionOffer: ({ chatId, choice }) => chats.offerCompaction(chatId, choice),
      CompactChat: ({ chatId, choice }) => chats.compact(chatId, choice),
      WatchCompactions: ({ chatId }) => compactionStore.changes(chatId),
      WatchCompactionActivity: ({ chatId }) => compactor.activity(chatId),
      EditCompaction: ({ chatId, throughId, summary }) =>
        compactor.edit(chatId, throughId, summary),
      UndoCompaction: ({ chatId, throughId }) => compactor.undo(chatId, throughId),
      WatchRecallSettings: () => recallSettings.changes,
      SetRecallSettings: ({ settings }) => recallSettings.set(settings),
      WatchDocuments: () => documentStore.changes,
      GetDocument: ({ id }) => documentStore.get(id),
      CreateDocument: (document) => documentStore.create(document),
      SaveDocument: (document) => documentStore.save(document),
      CountLinkingDocuments: ({ documentIds }) => documentStore.countLinkingDocuments(documentIds),
      DeleteDocuments: ({ documentIds }) => documentStore.delete(documentIds),
      MoveDocuments: ({ documentIds, folder }) => documentStore.move(documentIds, folder),
      WatchDiskTraces: () => diskTraces,
      ShowDiskTrace: ({ path }) => showDiskTrace(path),
      GetReleaseNotes: ({ from, to }) => changelog.getReleaseNotes(from, to),
      WatchChatStatistics: ({ chatId }) => statistics.watchChat(chatId),
      WatchOverallStatistics: () => statistics.watchOverall,
      WatchLastPlayed: () => statistics.watchLastPlayed,
      RecordChatOpened: ({ chatId }) => statistics.recordOpen(chatId),
      SetTheme: ({ setting }) => theme.set(setting),
      WatchUpdater: () => updater.state,
      CheckForUpdates: () => updater.check,
      DownloadUpdate: () => updater.download,
      InstallUpdate: () => updater.install,
      WatchUsage: (filter) => usageStore.watch(filter),
      WatchChatUsage: ({ chatId }) => usageStore.watchChat(chatId),
    });
  }),
);

export const layerBackend = RpcServer.layer(BackendRpcs, { disableFatalDefects: true }).pipe(
  Layer.merge(layerAssetProtocol),
  Layer.provide(layerHandlers),
  Layer.provide([
    Agent.layer,
    Campaigns.layer,
    Changelog.layer,
    DraftStore.layer,
    Statistics.layer,
    Theme.layer,
    Updater.layer,
  ]),
  Layer.provide(Chats.layer),
  Layer.provide([Compactor.layer, Recaller.layer]),
  Layer.provide(layerChatContexts),
  Layer.provide(AgentToolServer.layer),
  Layer.provide(layerAgentToolHandlers),
  Layer.provide(layerChatProviders),
  Layer.provide(Approvals.layer),
  Layer.provide([
    AgentStore.layer,
    Assets.layer,
    CampaignStore.layer,
    ChatStore.layer,
    CompactionSettingsStore.layer,
    CompactionStore.layer,
    RecallSettingsStore.layer,
    DocumentStore.layer,
    NarratorStore.layer,
  ]),
  Layer.provide([OpenRouter.layer, UsageStore.layer]),
  Layer.provide(layerDatabase),
  Layer.provide([FetchHttpClient.layer, layerChildProcesses]),
  Layer.provide(layerServerProtocol(listenForPorts)),
  Layer.tapCause((cause) => Effect.logError("The backend couldn't start", cause)),
  Layer.provide(layerLog),
);
