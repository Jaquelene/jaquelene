import { Effect } from "effect";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { CampaignSettingsStore } from "#main/campaigns/campaign-settings.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { NarratorToolServer } from "#main/campaigns/narrator-tool-server.ts";
import type { ChatBrief, ChatTools } from "#main/chats/chat-briefs.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { ChatProviders, findModel } from "#main/providers/chat-provider.ts";
import { Recaller } from "#main/recall/recaller.ts";

export const makeCampaignBriefs = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const documentStore = yield* DocumentStore;
  const settingsStore = yield* CampaignSettingsStore;
  const chatProviders = yield* ChatProviders;
  const recaller = yield* Recaller;
  const tools: ChatTools = { server: yield* NarratorToolServer };

  const canFollowLinks = Effect.fnUntraced(function* (choice: ModelChoice) {
    const { readsLinkedDocuments } = yield* settingsStore.get;
    const model = yield* findModel(chatProviders, choice);
    return readsLinkedDocuments && model?.capabilities.includes("tools") === true;
  });

  return Effect.fnUntraced(function* (chatId: string, choice: ModelChoice) {
    const followsLinks = yield* canFollowLinks(choice);
    const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list, {
      keepsLinks: followsLinks,
    });
    const narrator = yield* campaignStore.narrator(chatId);
    return {
      showsCompactionInReply: false,
      instructions: replaceLinks(narrator?.text ?? "").trim(),
      replaceLinks,
      ...(followsLinks ? { tools } : {}),
      recall: (history, compacted) =>
        recaller.recall({ chatId, choice, replaceLinks, history, compacted }),
    } satisfies ChatBrief;
  });
});
