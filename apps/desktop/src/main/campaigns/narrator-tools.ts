import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { Document } from "#bridge/documents.ts";
import { findLinkedFileIds } from "#bridge/files.ts";
import { toolInputs } from "#bridge/steps.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { DocumentStore } from "#main/files/document-store.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";
import { cutText } from "#main/tools/tool-text.ts";

const ReadDocument = Tool.make("ReadDocument", {
  description:
    "Read a document linked as [Name](file:id) in the documents you were given, when the story needs what it holds. Its text can link to more documents you may read. Very long text is cut, marked by isCut.",
  parameters: Schema.Struct(toolInputs.ReadDocument),
  success: Schema.Struct({ ...Document.fields, isCut: Schema.Boolean }),
  failure: Schema.String,
  failureMode: "return",
  dependencies: [ToolCaller],
}).annotate(Tool.Readonly, true);

export const NarratorToolkit = Toolkit.make(ReadDocument);

export const layerNarratorToolHandlers = NarratorToolkit.toLayer(
  Effect.gen(function* () {
    const campaignStore = yield* CampaignStore;
    const chatStore = yield* ChatStore;
    const documentStore = yield* DocumentStore;

    const givenTexts = Effect.fnUntraced(function* (chatId: string) {
      const narrator = yield* campaignStore.narrator(chatId);
      const messages = yield* chatStore.messages(chatId);
      const pending = yield* chatStore.pendingKnowledge(chatId);
      return [
        narrator?.text ?? "",
        ...[...messages.flatMap(({ knowledge }) => knowledge), ...pending].map(({ text }) => text),
      ];
    });

    const findLinked = Effect.fnUntraced(function* (chatId: string, id: string) {
      const visited = new Set<string>();
      let linked = (yield* givenTexts(chatId)).flatMap(findLinkedFileIds);
      while (linked.length > 0) {
        const unvisited = [...new Set(linked)].filter((linkedId) => !visited.has(linkedId));
        unvisited.forEach((linkedId) => visited.add(linkedId));
        const documents = yield* Effect.forEach(unvisited, documentStore.get);
        const target = documents.find((document) => document?.id === id);
        if (target) return target;
        linked = documents.flatMap((document) =>
          document ? findLinkedFileIds(document.text) : [],
        );
      }
      return null;
    });

    return NarratorToolkit.of({
      ReadDocument: ({ id }) =>
        Effect.gen(function* () {
          const { chatId } = yield* ToolCaller;
          const document = yield* findLinked(chatId, id);
          if (!document) {
            return yield* Effect.fail("None of the documents you were given link to this id.");
          }
          return { ...document, ...cutText(document.text) };
        }),
    });
  }),
);
