import { Effect } from "effect";
import { narratorReadsLinkedDocuments } from "#bridge/campaigns.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { NarratorToolkit } from "#main/campaigns/narrator-tools.ts";
import type { ChatBrief } from "#main/chats/chat-briefs.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { ChatProviders, findModel } from "#main/providers/chat-provider.ts";
import { Settings } from "#main/settings/settings.ts";
import { makeToolkitTools } from "#main/tools/toolkit-tools.ts";

export const makeCampaignBriefs = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const documentStore = yield* DocumentStore;
  const appSettings = yield* Settings;
  const chatProviders = yield* ChatProviders;
  const toolkit = yield* NarratorToolkit;
  const tools = makeToolkitTools({
    tools: toolkit.tools,
    handle: (name, input) => toolkit.handle(name as keyof typeof toolkit.tools, input),
  });

  const canFollowLinks = Effect.fnUntraced(function* (choice: ModelChoice) {
    const read = yield* appSettings.read;
    const model = yield* findModel(chatProviders, choice);
    return read(narratorReadsLinkedDocuments) && model?.capabilities.includes("tools") === true;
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
    } satisfies ChatBrief;
  });
});
