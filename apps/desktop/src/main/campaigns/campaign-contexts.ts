import { Effect } from "effect";
import { createDocumentLinkReplacer } from "#bridge/documents.ts";
import { buildBackground } from "#main/campaigns/build-background.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { DocumentStore } from "#main/documents/document-store.ts";

const summaryPrompt = `You keep the memory of a roleplaying campaign. The user plays a character; the assistant narrates the world and plays everyone else. Your summary replaces the earlier transcript, so the narrator can continue the story without it and never contradict it.

Write in the transcript's language, headings included, using these sections:

## Story so far
What happened, in order, in past tense. Give recent events the most detail.

## Characters
Everyone who appeared: who they are, their current state and whereabouts, what they want, and how they stand with the user's character.

## Places and things
Places visited and what is notable about them. Important items and who holds them.

## Established facts
What the story fixed about the world: rules, secrets revealed, deaths, debts, promises, injuries.

## Open threads
Unresolved goals, mysteries and plans, including anything the user's character said they would do.

## Style
How the story is told: voice, pacing, recurring conventions, and what the user enjoys or avoids.

Be concrete: keep names, numbers and the exact wording of lines that matter. Never invent or guess.`;

export const makeCampaignContexts = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const documentStore = yield* DocumentStore;

  return Effect.fnUntraced(function* (chatId: string) {
    const campaignDocuments = yield* campaignStore.documents(chatId);
    const replaceLinks = createDocumentLinkReplacer([
      ...campaignDocuments,
      ...(yield* documentStore.list),
    ]);
    return {
      background: buildBackground(campaignDocuments, replaceLinks),
      replaceLinks,
      summaryPrompt,
    };
  });
});
