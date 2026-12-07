import { Effect } from "effect";
import type { AssistantAttachment } from "#bridge/assistant.ts";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { getEntryName } from "#bridge/entries.ts";
import type { FileKind } from "#bridge/file-kinds.ts";
import { artworkSpecs, getScenarioTitle } from "#bridge/scenarios.ts";
import { AssistantStore } from "#main/assistant/assistant-store.ts";
import { AssistantToolServer } from "#main/assistant/assistant-tool-server.ts";
import type { ChatBrief, ChatTools } from "#main/chats/chat-briefs.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { DocumentStore } from "#main/files/document-store.ts";
import { Files } from "#main/files/files.ts";
import { ScenarioStore } from "#main/scenarios/scenario-store.ts";
import { Approvals } from "#main/tools/approvals.ts";

const assistantInstructions = `You are the assistant in Jaquelene, an app for roleplaying with AI. You help the user write the documents campaigns are built from (worlds, characters, narrators, openings), combine them into replayable scenarios, and think through their campaigns.

Read the user's files, scenarios and campaigns with your tools whenever it helps. Changes you make are proposals the user allows or declines; prefer small, exact edits over rewrites. A blocked proposal means changes are turned off, so tell the user what you would change instead.

Show images with ![name](file:id) on its own line.`;

const fileNouns: Record<FileKind, string> = { document: "Document", image: "Image" };

const attachedIntro =
  "The user shared these with you. Read them with your tools before you answer about them:";

export const makeAssistantBriefs = Effect.gen(function* () {
  const assistantStore = yield* AssistantStore;
  const chatStore = yield* ChatStore;
  const documentStore = yield* DocumentStore;
  const files = yield* Files;
  const scenarioStore = yield* ScenarioStore;
  const tools: ChatTools = { server: yield* AssistantToolServer, approvals: yield* Approvals };

  return Effect.fnUntraced(function* (chatId: string) {
    const documents = yield* documentStore.list;
    const chats = yield* chatStore.list;
    const findCampaign = (id: string) =>
      chats.find((known) => known.id === id && known.kind === "campaign");
    const describe = Effect.fnUntraced(function* (attachment: AssistantAttachment) {
      switch (attachment._tag) {
        case "File": {
          const file = yield* files.find(attachment.id);
          return file
            ? [`- ${fileNouns[file.kind]} ${JSON.stringify(getEntryName(file))}, id ${file.id}`]
            : [];
        }
        case "Campaign": {
          const campaign = findCampaign(attachment.id);
          return campaign
            ? [`- Campaign ${JSON.stringify(campaign.title)}, id ${attachment.id}`]
            : [];
        }
        case "ScenarioArtwork": {
          const scenario = yield* scenarioStore.get(attachment.scenarioId);
          const { label, aspectRatio } = artworkSpecs[attachment.slot];
          return scenario
            ? [
                `- The ${label.toLowerCase()} of scenario ${JSON.stringify(getScenarioTitle(scenario))}, id ${scenario.id}: make it at aspectRatio ${aspectRatio}, show it, then propose it as ${attachment.slot} with EditScenario.`,
              ]
            : [];
        }
      }
    });
    const attachments = yield* assistantStore.attachments(chatId);
    const attached = (yield* Effect.forEach(attachments, describe)).flat();
    return {
      showsCompactionInReply: true,
      instructions: [
        assistantInstructions,
        ...(attached.length > 0 ? [[attachedIntro, ...attached].join("\n")] : []),
      ].join("\n\n"),
      replaceLinks: createDocumentLinkReplacer(documents),
      tools,
    } satisfies ChatBrief;
  });
});
