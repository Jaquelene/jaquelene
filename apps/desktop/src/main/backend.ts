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
import { makeAssistantBriefs } from "#main/assistant/assistant-briefs.ts";
import { AssistantStore } from "#main/assistant/assistant-store.ts";
import { AssistantToolServer } from "#main/assistant/assistant-tool-server.ts";
import { layerAssistantToolHandlers } from "#main/assistant/assistant-toolkit.ts";
import { Assistant } from "#main/assistant/assistant.ts";
import { makeCampaignBriefs } from "#main/campaigns/campaign-briefs.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { Campaigns } from "#main/campaigns/campaigns.ts";
import { NarratorToolServer } from "#main/campaigns/narrator-tool-server.ts";
import { layerNarratorToolHandlers } from "#main/campaigns/narrator-tools.ts";
import { Changelog } from "#main/changelog/changelog.ts";
import { ChatBriefs } from "#main/chats/chat-briefs.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { Chats } from "#main/chats/chats.ts";
import { DraftStore } from "#main/chats/draft-store.ts";
import { HarnessSessions } from "#main/chats/harness-sessions.ts";
import { CompactionStore } from "#main/compaction/compaction-store.ts";
import { Compactor } from "#main/compaction/compactor.ts";
import { diskTraces, showDiskTrace } from "#main/disk/disk-traces.ts";
import { BlobStore } from "#main/files/blob-store.ts";
import { DocumentStore } from "#main/files/document-store.ts";
import { createFileQueries } from "#main/files/file-page.ts";
import { findFileUsage } from "#main/files/file-usage.ts";
import { Files } from "#main/files/files.ts";
import { Folders } from "#main/files/folders.ts";
import { ImageStore } from "#main/files/image-store.ts";
import { makeLibrary } from "#main/files/library.ts";
import { copyImage, exportImage } from "#main/images/export-images.ts";
import { ImageMaker } from "#main/images/image-maker.ts";
import { layerImageProtocol } from "#main/images/image-protocol.ts";
import { importImages } from "#main/images/import-images.ts";
import { listen } from "#main/listen.ts";
import { layerLog } from "#main/log.ts";
import { ChatProviders } from "#main/providers/chat-provider.ts";
import { OpenRouter } from "#main/providers/openrouter/openrouter.ts";
import { layerChatProviders, watchProviders } from "#main/providers/providers.ts";
import { Recaller } from "#main/recall/recaller.ts";
import { ScenarioStore } from "#main/scenarios/scenario-store.ts";
import { Scenarios } from "#main/scenarios/scenarios.ts";
import { SearchIndex } from "#main/search/search-index.ts";
import { Settings } from "#main/settings/settings.ts";
import { Statistics } from "#main/statistics/statistics.ts";
import { layerDatabase } from "#main/storage/database.ts";
import { layerTheme } from "#main/theme.ts";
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
    const files = yield* Files;
    const imageStore = yield* ImageStore;
    const sql = yield* SqlClient.SqlClient;
    const findUsage = Effect.provideService(findFileUsage, SqlClient.SqlClient, sql);
    const folders = yield* Folders;
    const fileQueries = createFileQueries(yield* makeLibrary, findUsage);
    const campaigns = yield* Campaigns;
    const campaignStore = yield* CampaignStore;
    const changelog = yield* Changelog;
    const draftStore = yield* DraftStore;
    const documentStore = yield* DocumentStore;
    const openRouter = yield* OpenRouter;
    const chatProviders = yield* ChatProviders;
    const chats = yield* Chats;
    const chatStore = yield* ChatStore;
    const compactionStore = yield* CompactionStore;
    const compactor = yield* Compactor;
    const scenarioStore = yield* ScenarioStore;
    const scenarios = yield* Scenarios;
    const settings = yield* Settings;
    const searchIndex = yield* SearchIndex;
    const statistics = yield* Statistics;
    const updater = yield* Updater;
    const usageStore = yield* UsageStore;
    return BackendRpcs.of({
      WatchOpenRouter: () => openRouter.changes,
      CheckOpenRouter: () => openRouter.check,
      ConnectOpenRouter: ({ key }) => openRouter.connect(key),
      DisconnectOpenRouter: () => openRouter.disconnect,
      WatchProviders: () => watchProviders(chatProviders),
      MessageAssistant: ({ chatId, ...message }) => assistant.send(chatId, message),
      WatchAssistantThreads: ({ attachment }) => assistant.threads(attachment),
      WatchApprovals: () => approvals.changes,
      AnswerApproval: ({ id, allow }) => approvals.answer(id, allow),
      WatchAppliedChanges: () => approvals.applied,
      WatchImages: () => imageStore.changes,
      AddImage: ({ bytes, name, folderId }) =>
        imageStore.add(bytes, name, { folderId, provenance: null }),
      ImportImages: ({ folderId }) =>
        Effect.provideService(importImages(folderId), ImageStore, imageStore),
      ExportImage: (image) => Effect.provideService(exportImage(image), ImageStore, imageStore),
      CopyImage: ({ id }) => Effect.provideService(copyImage(id), ImageStore, imageStore),
      WatchFilePage: ({ query, limit, reveal }) => fileQueries.watch(query, limit, reveal),
      ResolveEntries: ({ query, except }) => fileQueries.resolve(query, except),
      RenameFile: ({ id, name }) => files.rename(id, name),
      MoveFiles: ({ fileIds, folderId }) => files.move(fileIds, folderId),
      WatchFolders: () => folders.changes,
      CreateFolder: ({ name, parentId }) => folders.create(name, parentId),
      EnsureFolder: ({ name, parentId }) => folders.ensure(name, parentId),
      RenameFolder: ({ id, name }) => folders.rename(id, name),
      MoveFolders: ({ folderIds, parentId }) => folders.move(folderIds, parentId),
      DeleteFolders: ({ folderIds }) => folders.delete(folderIds),
      DeleteFiles: ({ fileIds }) => files.delete(fileIds),
      GetFileUsage: () => findUsage,
      GetFileProvenance: ({ id }) => files.provenance(id),
      WatchCampaignScenarios: () => campaigns.scenarioIds,
      WatchCampaignNarrator: ({ chatId }) => campaignStore.narratorChanges(chatId),
      SetCampaignNarrator: ({ chatId, narratorId }) =>
        campaignStore.setNarrator(chatId, narratorId),
      WatchScenarios: () => scenarioStore.changes,
      GetScenario: ({ id }) => scenarioStore.get(id),
      SaveScenario: (scenario) => scenarioStore.save(scenario),
      RenameScenario: ({ id, title }) => scenarioStore.rename(id, title),
      GetKeptScenarioPieces: ({ scenarioIds }) => scenarios.keptPieceNames(scenarioIds),
      DeleteScenarios: ({ scenarioIds }) => scenarios.delete(scenarioIds),
      DuplicateScenario: ({ scenarioId }) => scenarios.duplicate(scenarioId),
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
      RenameChat: ({ chatId, title }) => chats.rename(chatId, title),
      DeleteChats: ({ chatIds }) => chats.delete(chatIds),
      GetCompactionOffer: ({ chatId, choice }) => chats.offerCompaction(chatId, choice),
      DismissCompactionOffer: ({ chatId }) => compactor.dismissOffer(chatId),
      CompactChat: ({ chatId, choice }) => chats.compact(chatId, choice),
      WatchCompactions: ({ chatId }) => compactionStore.changes(chatId),
      WatchCompactionActivity: ({ chatId }) => compactor.activity(chatId),
      EditCompaction: ({ chatId, throughId, summary }) =>
        compactor.edit(chatId, throughId, summary),
      UndoCompaction: ({ chatId, throughId }) => compactor.undo(chatId, throughId),
      WatchDocuments: () => documentStore.changes,
      GetDocument: ({ id }) => documentStore.get(id),
      CreateDocument: ({ folderId, ...document }) =>
        documentStore.create(document, { folderId, provenance: null }),
      SaveDocument: (document) => documentStore.save(document),
      Search: ({ query }) => searchIndex.search(query),
      WatchSettings: () => settings.values,
      SetSetting: ({ key, value }) => settings.set(key, value),
      ClearSetting: ({ key }) => settings.clear(key),
      WatchCampaignSettings: ({ chatId }) => settings.campaignValues(chatId),
      SetCampaignSetting: ({ chatId, key, value }) => settings.setForCampaign(chatId, key, value),
      ClearCampaignSetting: ({ chatId, key }) => settings.clearForCampaign(chatId, key),
      WatchDiskTraces: () => diskTraces,
      ShowDiskTrace: ({ path }) => showDiskTrace(path),
      GetReleaseNotes: ({ from, to }) => changelog.getReleaseNotes(from, to),
      WatchChatStatistics: ({ chatId }) => statistics.watchChat(chatId),
      WatchOverallStatistics: () => statistics.watchOverall,
      RecordChatOpened: ({ chatId }) => statistics.recordOpen(chatId),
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
  Layer.merge(layerImageProtocol),
  Layer.provide(layerHandlers),
  Layer.provide([
    Assistant.layer,
    Campaigns.layer,
    Scenarios.layer,
    Changelog.layer,
    DraftStore.layer,
    Statistics.layer,
    layerTheme,
    Updater.layer,
  ]),
  Layer.provide(Chats.layer),
  Layer.provide(layerChatBriefs),
  Layer.provide([Compactor.layer, Recaller.layer, HarnessSessions.layer]),
  Layer.provide([AssistantToolServer.layer, NarratorToolServer.layer]),
  Layer.provide([layerAssistantToolHandlers, layerNarratorToolHandlers]),
  Layer.provide(ImageMaker.layer.pipe(Layer.provideMerge(layerChatProviders))),
  Layer.provide(Approvals.layer),
  Layer.provide(ScenarioStore.layer),
  Layer.provide([
    AssistantStore.layer,
    CampaignStore.layer,
    CompactionStore.layer,
    DocumentStore.layer,
    Folders.layer,
    ImageStore.layer,
    UsageStore.layer,
  ]),
  Layer.provide([ChatStore.layer, Files.layer.pipe(Layer.provideMerge(BlobStore.layer))]),
  Layer.provide([OpenRouter.layer, SearchIndex.layer]),
  Layer.provide(Settings.layer.pipe(Layer.provideMerge(layerDatabase))),
  Layer.provide([FetchHttpClient.layer, layerChildProcesses]),
  Layer.provide(layerServerProtocol(listenForPorts)),
  Layer.tapCause((cause) => Effect.logError("The backend couldn't start", cause)),
  Layer.provide(layerLog),
);
