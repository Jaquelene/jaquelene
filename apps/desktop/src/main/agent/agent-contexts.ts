import { Effect } from "effect";
import type { AgentContext } from "#bridge/agent.ts";
import { createDocumentLinkReplacer, getDocumentName } from "#bridge/documents.ts";
import { AgentStore } from "#main/agent/agent-store.ts";
import { makeAgentTools } from "#main/agent/agent-tools.ts";
import type { ChatContext } from "#main/chats/chat-contexts.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { DocumentStore } from "#main/documents/document-store.ts";

const instructions = `You are the agent in Jaquelene, an app for roleplaying with AI. You help the user craft the documents their campaigns are built from, like worlds, characters, openings and instructions, and think through their campaigns.

Use your tools to search and read the user's documents and campaigns whenever it helps. To change a document or add one, propose it with EditDocument or CreateDocument; the user reviews each proposal and allows it or not. Prefer small, exact edits over rewriting whole documents.`;

const sharedIntro =
  "The user shared these with you. Read them with your tools before you answer about them:";

export const makeAgentContexts = Effect.gen(function* () {
  const agentStore = yield* AgentStore;
  const chatStore = yield* ChatStore;
  const documentStore = yield* DocumentStore;
  const tools = yield* makeAgentTools;

  return Effect.fnUntraced(function* (chatId: string) {
    const documents = yield* documentStore.list;
    const chats = yield* chatStore.list;
    const describe = ({ _tag, id }: AgentContext) => {
      if (_tag === "Document") {
        const document = documents.find((known) => known.id === id);
        return document
          ? [`- Document ${JSON.stringify(getDocumentName(document))}, id ${id}`]
          : [];
      }
      const campaign = chats.find((known) => known.id === id && known.kind === "campaign");
      return campaign ? [`- Campaign ${JSON.stringify(campaign.title)}, id ${id}`] : [];
    };
    const shared = (yield* agentStore.context(chatId)).flatMap(describe);
    const context: ChatContext = {
      background: [
        instructions,
        ...(shared.length > 0 ? [[sharedIntro, ...shared].join("\n")] : []),
      ].join("\n\n"),
      replaceLinks: createDocumentLinkReplacer(documents),
      tools,
    };
    return context;
  });
});
