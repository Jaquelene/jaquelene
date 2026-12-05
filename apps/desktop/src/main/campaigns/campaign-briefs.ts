import { Effect } from "effect";
import { narratorReadsLinkedDocuments } from "#bridge/campaigns.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { NarratorToolServer } from "#main/campaigns/narrator-tool-server.ts";
import type { ChatBrief, ChatTools } from "#main/chats/chat-briefs.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { ChatProviders, findModel } from "#main/providers/chat-provider.ts";
import { Recaller } from "#main/recall/recaller.ts";
import { Settings } from "#main/settings/settings.ts";

export const makeCampaignBriefs = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const documentStore = yield* DocumentStore;
  const appSettings = yield* Settings;
  const chatProviders = yield* ChatProviders;
  const recaller = yield* Recaller;
  const tools: ChatTools = { server: yield* NarratorToolServer };

  const canFollowLinks = Effect.fnUntraced(function* (chatId: string, choice: ModelChoice) {
    const isOn = yield* appSettings.get(narratorReadsLinkedDocuments, chatId);
    const model = yield* findModel(chatProviders, choice);
    return isOn && model?.capabilities.includes("tools") === true;
  });

  return Effect.fnUntraced(function* (chatId: string, choice: ModelChoice) {
    const followsLinks = yield* canFollowLinks(chatId, choice);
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
