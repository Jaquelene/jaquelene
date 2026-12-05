import { NodeChildProcessSpawner, NodeFileSystem, NodePath } from "@effect/platform-node-shared";
import { layerServerProtocol, type ServerPort } from "@jaquelene/port-rpc/server";
import { Cause, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcServer } from "effect/rpc";
import { SqlClient } from "effect/sql";
import { ipcMain, type IpcMainEvent } from "electron";
import { connectChannel } from "#bridge/channel.ts";
import { LogCrashes, loggedCrashName } from "#bridge/log.ts";
import { BackendRpcs } from "#bridge/rpc.ts";
import { layerAssetProtocol } from "#main/assets/asset-protocol.ts";
import { findAssetUsage } from "#main/assets/asset-usage.ts";
import { Assets } from "#main/assets/assets.ts";
import { copyAsset, saveAsset } from "#main/assets/export-assets.ts";
import { createFileQueries } from "#main/assets/file-page.ts";
import { importAssets } from "#main/assets/import-assets.ts";
import { makeAssistantBriefs } from "#main/assistant/assistant-briefs.ts";
import { AssistantStore } from "#main/assistant/assistant-store.ts";
import { AssistantToolServer } from "#main/assistant/assistant-tool-server.ts";
import { layerAssistantToolHandlers } from "#main/assistant/assistant-toolkit.ts";
import { Assistant } from "#main/assistant/assistant.ts";
import { makeCampaignBriefs } from "#main/campaigns/campaign-briefs.ts";
import { CampaignSettingsStore } from "#main/campaigns/campaign-settings.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { Campaigns } from "#main/campaigns/campaigns.ts";
import { NarratorToolServer } from "#main/campaigns/narrator-tool-server.ts";
import { layerNarratorToolHandlers } from "#main/campaigns/narrator-tools.ts";
import { Changelog } from "#main/changelog/changelog.ts";
import { ChatBriefs } from "#main/chats/chat-briefs.ts";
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
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { OpenRouter } from "#main/providers/openrouter/openrouter.ts";
import { layerChatProviders, watchProviders } from "#main/providers/providers.ts";
import { TurnedOffProvidersStore } from "#main/providers/turned-off-providers.ts";
import { RecallSettingsStore } from "#main/recall/recall-settings.ts";
import { Recaller } from "#main/recall/recaller.ts";
import { ScenarioStore } from "#main/scenarios/scenario-store.ts";
import { SearchIndex } from "#main/search/search-index.ts";
import { Statistics } from "#main/statistics/statistics.ts";
import { layerDatabase } from "#main/storage/database.ts";
import { Theme } from "#main/theme.ts";
import { Approvals } from "#main/tools/approvals.ts";
import { Updater } from "#main/updater.ts";
import { UsageStore } from "#main/usage/usage-store.ts";

const layerChildProcesses = NodeChildProcessSpawner.layer.pipe(
  Layer.provide([NodeFileSystem.layer, NodePath.layer]),
);

const layerChatBriefs = Layer.effect(ChatBriefs)(
  Effect.all({ campaign: makeCampaignBriefs, assistant: makeAssistantBriefs }),
);

function listenForPorts(accept: (port: ServerPort) => void) {
  return listen(ipcMain, connectChannel, ({ ports: [port] }: IpcMainEvent) => {
    if (port) accept(port);
  });
}

const layerHandlers = BackendRpcs.toLayer(
  Effect.gen(function* () {
    const assistant = yield* Assistant;
    const approvals = yield* Approvals;
    const assets = yield* Assets;
    const sql = yield* SqlClient.SqlClient;
    const findUsage = Effect.provideService(findAssetUsage, SqlClient.SqlClient, sql);
    const fileQueries = createFileQueries(assets.changes, findUsage);
    const campaigns = yield* Campaigns;
    const campaignStore = yield* CampaignStore;
    const campaignSettings = yield* CampaignSettingsStore;
    const changelog = yield* Changelog;
    const draftStore = yield* DraftStore;
    const documentStore = yield* DocumentStore;
    const openRouter = yield* OpenRouter;
    const chatProviders = yield* ChatProviders;
    const chats = yield* Chats;
    const chatStore = yield* ChatStore;
    const compactionSettings = yield* CompactionSettingsStore;
    const compactionStore = yield* CompactionStore;
    const compactor = yield* Compactor;
    const recallSettings = yield* RecallSettingsStore;
    const turnedOffProviders = yield* TurnedOffProvidersStore;
    const scenarioStore = yield* ScenarioStore;
    const searchIndex = yield* SearchIndex;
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
      MessageAssistant: ({ chatId, ...message }) => assistant.send(chatId, message),
      WatchAssistantThreads: ({ attachment }) => assistant.threads(attachment),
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
      GetAssetUsage: () => findUsage,
      WatchFilePage: ({ query, limit, reveal }) => fileQueries.watch(query, limit, reveal),
      ResolveFiles: ({ query, except }) => fileQueries.resolve(query, except),
      RenameAsset: ({ id, name }) => assets.rename(id, name),
      DeleteAssets: ({ assetIds }) => assets.delete(assetIds),
      WatchCampaignScenarios: () => campaigns.scenarioIds,
      GetCampaignExcerpt: ({ chatId }) => campaigns.excerpt(chatId),
      WatchCampaignNarrator: ({ chatId }) => campaignStore.narratorChanges(chatId),
      SetCampaignNarrator: ({ chatId, narratorId }) =>
        campaignStore.setNarrator(chatId, narratorId),
      WatchCampaignSettings: () => campaignSettings.changes,
      SetCampaignSettings: ({ settings }) => campaignSettings.set(settings),
      WatchScenarios: () => scenarioStore.changes,
      GetScenario: ({ id }) => scenarioStore.get(id),
      SaveScenario: (scenario) => scenarioStore.save(scenario),
      DeleteScenarios: ({ scenarioIds }) => scenarioStore.delete(scenarioIds),
      PlayScenario: ({ scenarioId }) => campaigns.play(scenarioId),
      WatchChats: ({ kind }) => chats.changes(kind),
      WatchReplyingChats: () => chats.replying,
      WatchChat: ({ chatId }) => chats.watch(chatId),
      LoadOlderMessages: ({ chatId, beforeId }) => chats.loadOlder(chatId, beforeId),
      WatchChatKnowledge: ({ chatId }) => chatStore.knowledge(chatId),
      SendMessage: ({ chatId, ...message }) => chats.send(chatId, message),
      EditMessage: ({ chatId, messageId, text }) => chats.edit(chatId, messageId, text),
      DeleteMessages: ({ chatId, firstId, lastId }) =>
        chats.deleteMessages(chatId, firstId, lastId),
      RegenerateReply: ({ chatId, choice }) => chats.regenerate(chatId, choice),
      SelectVersion: ({ chatId, messageId }) => chats.selectVersion(chatId, messageId),
      GetDraft: ({ chatId }) => draftStore.get(chatId),
      SaveDraftText: ({ chatId, text }) => draftStore.saveText(chatId, text),
      SaveDraftImages: ({ chatId, imageIds }) => draftStore.saveImages(chatId, imageIds),
      StopReply: ({ chatId }) => chats.stop(chatId),
      MarkChatRead: ({ chatId }) => chats.markRead(chatId),
      DeleteChats: ({ chatIds }) => chats.delete(chatIds),
      WatchTurnedOffProviders: () => turnedOffProviders.changes,
      SetTurnedOffProviders: ({ turnedOff }) => turnedOffProviders.set(turnedOff),
      WatchCompactionSettings: ({ kind }) => compactionSettings[kind].changes,
      SetCompactionSettings: ({ kind, settings }) => compactionSettings[kind].set(settings),
      GetCompactionOffer: ({ chatId, choice }) => chats.offerCompaction(chatId, choice),
      DismissCompactionOffer: ({ chatId }) => compactor.dismissOffer(chatId),
      CompactChat: ({ chatId, choice }) => chats.compact(chatId, choice),
      WatchCompactions: ({ chatId }) => compactionStore.changes(chatId),
      WatchCompactionActivity: ({ chatId }) => compactor.activity(chatId),
      EditCompaction: ({ chatId, throughId, summary }) =>
        compactor.edit(chatId, throughId, summary),
      UndoCompaction: ({ chatId, throughId }) => compactor.undo(chatId, throughId),
      WatchRecallSettings: ({ kind }) => recallSettings[kind].changes,
      SetRecallSettings: ({ kind, settings }) => recallSettings[kind].set(settings),
      WatchDocuments: () => documentStore.changes,
      GetDocument: ({ id }) => documentStore.get(id),
      CreateDocument: (document) => documentStore.create(document),
      SaveDocument: (document) => documentStore.save(document),
      GetDocumentUses: ({ documentIds }) =>
        Effect.all({
          linkingDocumentCount: documentStore.countLinkingDocuments(documentIds),
          narratedCampaignTitles: campaignStore.titlesNarratedBy(documentIds),
          scenarioTitles: scenarioStore.titlesUsing(documentIds),
        }),
      DeleteDocuments: ({ documentIds }) => documentStore.delete(documentIds),
      MoveDocuments: ({ documentIds, folder }) => documentStore.move(documentIds, folder),
      Search: ({ query }) => searchIndex.search(query),
      WatchDiskTraces: () => diskTraces,
      ShowDiskTrace: ({ path }) => showDiskTrace(path),
      GetReleaseNotes: ({ from, to }) => changelog.getReleaseNotes(from, to),
      WatchChatStatistics: ({ chatId }) => statistics.watchChat(chatId),
      WatchOverallStatistics: () => statistics.watchOverall,
      RecordChatOpened: ({ chatId }) => statistics.recordOpen(chatId),
      SetTheme: ({ setting }) => theme.set(setting),
      LogError: ({ message }) => Effect.logError("The interface failed", message),
      WatchUpdater: () => updater.state,
      CheckForUpdates: () => updater.check,
      DownloadUpdate: () => updater.download,
      InstallUpdate: () => updater.install,
      WatchUsage: (filter) => usageStore.watch(filter),
      WatchChatUsage: ({ chatId }) => usageStore.watchChat(chatId),
      WatchContextTokens: ({ chatId }) => usageStore.watchContextTokens(chatId),
    });
  }),
);

function markLogged(defect: unknown) {
  const crash = new Error(defect instanceof Error ? defect.message : String(defect), {
    cause: defect,
  });
  crash.name = loggedCrashName;
  return crash;
}

const layerLogCrashes = Layer.succeed(LogCrashes)((effect, { rpc }) =>
  effect.pipe(
    Effect.tapCause((cause) =>
      Cause.hasDies(cause) ? Effect.logError(`${rpc._tag} failed`, cause) : Effect.void,
    ),
    Effect.catchDefect((defect) => Effect.die(markLogged(defect))),
  ),
);

export const layerBackend = RpcServer.layer(BackendRpcs, { disableFatalDefects: true }).pipe(
  Layer.provide(layerLogCrashes),
  Layer.merge(layerAssetProtocol),
  Layer.provide(layerHandlers),
  Layer.provide([
    Assistant.layer,
    Campaigns.layer,
    Changelog.layer,
    DraftStore.layer,
    Statistics.layer,
    Theme.layer,
    Updater.layer,
  ]),
  Layer.provide(Chats.layer),
  Layer.provide([Compactor.layer, Recaller.layer]),
  Layer.provide(layerChatBriefs),
  Layer.provide([AssistantToolServer.layer, NarratorToolServer.layer]),
  Layer.provide([layerAssistantToolHandlers, layerNarratorToolHandlers]),
  Layer.provide(layerChatProviders),
  Layer.provide(Approvals.layer),
  Layer.provide(ScenarioStore.layer),
  Layer.provide([
    AssistantStore.layer,
    Assets.layer,
    CampaignStore.layer,
    CampaignSettingsStore.layer,
    CompactionSettingsStore.layer,
    CompactionStore.layer,
    RecallSettingsStore.layer,
    DocumentStore.layer,
    TurnedOffProvidersStore.layer,
    UsageStore.layer,
  ]),
  Layer.provide(ChatStore.layer),
  Layer.provide([OpenRouter.layer, SearchIndex.layer]),
  Layer.provide(layerDatabase),
  Layer.provide([FetchHttpClient.layer, layerChildProcesses]),
  Layer.provide(layerServerProtocol(listenForPorts)),
  Layer.tapCause((cause) => Effect.logError("The backend couldn't start", cause)),
  Layer.provide(layerLog),
);
