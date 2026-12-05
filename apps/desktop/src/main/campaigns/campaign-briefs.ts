import { Effect } from "effect";
import { modelRules } from "#bridge/chats.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import { CampaignSettingsStore } from "#main/campaigns/campaign-settings.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { NarratorToolkit } from "#main/campaigns/narrator-tools.ts";
import type { ChatBrief } from "#main/chats/chat-briefs.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { ChatProviders, findModel } from "#main/providers/chat-provider.ts";
import { makeToolkitTools } from "#main/tools/toolkit-tools.ts";

export const makeCampaignBriefs = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const documentStore = yield* DocumentStore;
  const settingsStore = yield* CampaignSettingsStore;
  const chatProviders = yield* ChatProviders;
  const toolkit = yield* NarratorToolkit;
  const tools = makeToolkitTools({
    tools: toolkit.tools,
    handle: (name, input) => toolkit.handle(name as keyof typeof toolkit.tools, input),
  });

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
      providers: modelRules.campaign.providers,
      showsCompactionInReply: false,
      instructions: replaceLinks(narrator?.text ?? "").trim(),
      replaceLinks,
      ...(followsLinks ? { tools } : {}),
    } satisfies ChatBrief;
  });
});
