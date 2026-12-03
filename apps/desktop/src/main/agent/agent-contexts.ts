import { Effect } from "effect";
import type { AgentContext } from "#bridge/agent.ts";
import { createDocumentLinkReplacer, type Document, getDocumentName } from "#bridge/documents.ts";
import { AgentStore } from "#main/agent/agent-store.ts";
import { makeAgentTools } from "#main/agent/agent-tools.ts";
import { makeCampaignReader } from "#main/campaigns/campaign-reader.ts";
import type { ChatContext } from "#main/chats/chat-contexts.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { formatDocument } from "#main/documents/format-document.ts";
import { cutText } from "#main/tools/tool-text.ts";

const instructions = `You are the agent in Jaquelene, an app for roleplaying with AI. You help the user craft the documents their campaigns are built from, like worlds, characters, openings and instructions, and think through their campaigns.

Use your tools to search and read the user's documents and campaigns whenever it helps. You can't change them yourself. When you suggest a change, write it out in full so the user can copy it.`;

const sharedIntro = "The user shared these with you:";
const cutNote = "\n\n[The rest of this document is cut.]";

function describeDocument(document: Document, replaceLinks: (text: string) => string) {
  const { text, isCut } = cutText(replaceLinks(document.text).trim());
  return formatDocument(getDocumentName(document), isCut ? text + cutNote : text);
}

export const makeAgentContexts = Effect.gen(function* () {
  const agentStore = yield* AgentStore;
  const documentStore = yield* DocumentStore;
  const reader = yield* makeCampaignReader;
  const tools = yield* makeAgentTools;

  const describe = (context: AgentContext, replaceLinks: (text: string) => string) =>
    context._tag === "Campaign"
      ? Effect.map(
          reader.preview(context.id),
          (preview) =>
            preview && `<campaign>\n${JSON.stringify({ id: context.id, ...preview })}\n</campaign>`,
        )
      : Effect.map(
          documentStore.get(context.id),
          (document) => document && describeDocument(document, replaceLinks),
        );

  return Effect.fnUntraced(function* (chatId: string) {
    const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
    const shared = yield* Effect.forEach(yield* agentStore.context(chatId), (context) =>
      describe(context, replaceLinks),
    );
    const described = shared.filter((text) => text !== null);
    const intro = described.length > 0 ? [sharedIntro] : [];
    const context: ChatContext = {
      background: [instructions, ...intro, ...described].join("\n\n"),
      replaceLinks,
      tools,
    };
    return context;
  });
});
