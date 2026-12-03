import { Effect } from "effect";
import { createDocumentLinkReplacer, getDocumentName } from "#bridge/documents.ts";
import { describePlayer } from "#main/campaigns/build-background.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { describeDocument } from "#main/documents/format-document.ts";

export const makeDescribeCampaign = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const chatStore = yield* ChatStore;
  const documentStore = yield* DocumentStore;

  return Effect.fnUntraced(function* (campaignId: string) {
    const campaign = (yield* chatStore.list).find(({ id }) => id === campaignId);
    if (campaign?.kind !== "campaign") return null;
    const campaignDocuments = yield* campaignStore.documents(campaignId);
    const replaceLinks = createDocumentLinkReplacer([
      ...campaignDocuments,
      ...(yield* documentStore.list),
    ]);
    const documents = campaignDocuments.flatMap((document) => [
      ...(document.role === "pc" ? [describePlayer(getDocumentName(document))] : []),
      describeDocument(document, replaceLinks),
    ]);
    const messages = (yield* chatStore.messages(campaignId)).map(
      ({ role, text }) => `<message role="${role}">\n${replaceLinks(text).trim()}\n</message>`,
    );
    return [
      `<campaign name=${JSON.stringify(campaign.title)}>`,
      ...documents,
      "<transcript>",
      ...messages,
      "</transcript>",
      "</campaign>",
    ].join("\n");
  });
});
