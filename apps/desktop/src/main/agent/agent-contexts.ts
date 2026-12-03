import { Effect } from "effect";
import type { AgentContext } from "#bridge/agent.ts";
import { createDocumentLinkReplacer, getDocumentName } from "#bridge/documents.ts";
import { AgentStore } from "#main/agent/agent-store.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import type { ChatContext } from "#main/chats/chat-contexts.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { formatDocument } from "#main/documents/format-document.ts";

const instructions = `You are the agent in Jaquelene, an app for roleplaying with AI. You help the user craft the documents their campaigns are built from, like worlds, characters, openings and instructions, and think through their campaigns.

You can't change documents or campaigns yourself. When you suggest a change, write it out in full so the user can copy it.`;

const sharedIntro = "The user shared these with you:";

export const makeAgentContexts = Effect.gen(function* () {
  const agentStore = yield* AgentStore;
  const campaignStore = yield* CampaignStore;
  const chatStore = yield* ChatStore;
  const documentStore = yield* DocumentStore;

  const describeCampaign = Effect.fnUntraced(function* (campaignId: string) {
    const campaign = (yield* chatStore.list).find(({ id }) => id === campaignId);
    if (campaign?.kind !== "campaign") return null;
    const campaignDocuments = yield* campaignStore.documents(campaignId);
    const replaceLinks = createDocumentLinkReplacer([
      ...campaignDocuments,
      ...(yield* documentStore.list),
    ]);
    const documents = campaignDocuments.map((document) =>
      formatDocument(getDocumentName(document), replaceLinks(document.text).trim()),
    );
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

  const describe = (context: AgentContext, replaceLinks: (text: string) => string) =>
    context._tag === "Campaign"
      ? describeCampaign(context.id)
      : Effect.map(
          documentStore.get(context.id),
          (document) =>
            document &&
            formatDocument(getDocumentName(document), replaceLinks(document.text).trim()),
        );

  return Effect.fnUntraced(function* (chatId: string) {
    const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
    const shared = yield* Effect.forEach(yield* agentStore.context(chatId), (context) =>
      describe(context, replaceLinks),
    );
    const described = shared.filter((text) => text !== null);
    const context: ChatContext = {
      background: [instructions, ...(described.length > 0 ? [sharedIntro, ...described] : [])].join(
        "\n\n",
      ),
      replaceLinks,
    };
    return context;
  });
});
