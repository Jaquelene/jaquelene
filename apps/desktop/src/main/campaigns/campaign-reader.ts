import { Effect, Schema } from "effect";
import { ChatMessage, KnowledgeRole, type KnowledgeSnapshot } from "#bridge/chats.ts";
import { createDocumentLinkReplacer, type Document, getDocumentName } from "#bridge/documents.ts";
import { CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { searchTerms, toMatchQuery } from "#main/search/match-query.ts";
import { cutText, maxMatches, snippetAround, toolTextLimit } from "#main/tools/tool-text.ts";

const role = ChatMessage.fields.role;

export const CampaignOverview = Schema.Struct({
  title: Schema.String,
  scenario: Schema.NullOr(Schema.Struct({ id: Schema.String, title: Schema.String })),
  narrator: Schema.NullOr(
    Schema.Struct({
      id: Schema.String,
      name: Schema.String,
      text: Schema.String,
      isCut: Schema.Boolean,
    }),
  ),
  character: Schema.NullOr(Schema.String),
  knowledge: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      name: Schema.String,
      role: Schema.NullOr(KnowledgeRole),
      messageIndex: Schema.NullOr(Schema.Number),
      text: Schema.String,
      isCut: Schema.Boolean,
    }),
  ),
  messageCount: Schema.Number,
});
export type CampaignOverview = typeof CampaignOverview.Type;

const TranscriptMessage = Schema.Struct({
  index: Schema.Number,
  role,
  text: Schema.String,
  isCut: Schema.Boolean,
});
type TranscriptMessage = typeof TranscriptMessage.Type;
type TranscriptEntry = TranscriptMessage & { readonly id: string };

export const TranscriptPage = Schema.Struct({
  messages: Schema.Array(TranscriptMessage),
  hasEarlier: Schema.Boolean,
});
export type TranscriptPage = typeof TranscriptPage.Type;

export const TranscriptMatch = Schema.Struct({
  index: Schema.Number,
  role,
  snippet: Schema.String,
});

function pageBefore(transcript: readonly TranscriptEntry[], before?: number): TranscriptPage {
  const earlier = transcript.filter(({ index }) => before === undefined || index < before);
  const messages: TranscriptMessage[] = [];
  let room = toolTextLimit;
  for (let at = earlier.length - 1; at >= 0; at--) {
    const message = earlier[at];
    if (!message || (messages.length > 0 && message.text.length > room)) break;
    const { text, isCut } = cutText(message.text, room);
    messages.unshift({ index: message.index, role: message.role, text, isCut });
    room -= text.length;
  }
  return { messages, hasEarlier: messages.length < earlier.length };
}

interface OpenCampaign {
  readonly title: string;
  readonly scenario: CampaignOverview["scenario"];
  readonly narrator: Document | null;
  readonly knowledge: ReadonlyArray<KnowledgeSnapshot & { readonly messageIndex: number | null }>;
  readonly replaceLinks: (text: string) => string;
  readonly transcript: ReadonlyArray<TranscriptEntry>;
}

function toOverview({
  title,
  scenario,
  narrator,
  knowledge,
  replaceLinks,
  transcript,
}: OpenCampaign): CampaignOverview {
  const character = knowledge.find(({ role }) => role === "character");
  let room = toolTextLimit;
  function cut(text: string) {
    const result = cutText(text.trim(), room);
    room -= result.text.length;
    return result;
  }
  return {
    title,
    scenario,
    narrator: narrator && {
      id: narrator.id,
      name: getDocumentName(narrator),
      ...cut(replaceLinks(narrator.text)),
    },
    character: character ? getDocumentName(character) : null,
    knowledge: knowledge.map((snapshot) => ({
      id: snapshot.documentId,
      name: getDocumentName(snapshot),
      role: snapshot.role,
      messageIndex: snapshot.messageIndex,
      ...cut(replaceLinks(snapshot.text)),
    })),
    messageCount: transcript.length,
  };
}

export const makeCampaignReader = Effect.gen(function* () {
  const campaignStore = yield* CampaignStore;
  const chatStore = yield* ChatStore;
  const documentStore = yield* DocumentStore;

  const open = Effect.fnUntraced(function* (
    campaignId: string,
  ): Effect.fn.Return<OpenCampaign | null> {
    const campaign = (yield* chatStore.list).find(({ id }) => id === campaignId);
    if (campaign?.kind !== "campaign") return null;
    const replaceLinks = createDocumentLinkReplacer(yield* documentStore.list);
    const messages = yield* chatStore.messages(campaignId);
    const transcript = messages.flatMap(({ id, role, text }, index) =>
      text === "" ? [] : [{ id, index, role, text: replaceLinks(text).trim(), isCut: false }],
    );
    const knowledge = [
      ...messages.flatMap((message, messageIndex) =>
        message.knowledge.map((snapshot) => ({ ...snapshot, messageIndex })),
      ),
      ...(yield* chatStore.pendingKnowledge(campaignId)).map((snapshot) => ({
        ...snapshot,
        messageIndex: null,
      })),
    ];
    const narrator = yield* campaignStore.narrator(campaignId);
    const scenario = yield* campaignStore.scenarioOf(campaignId);
    return { title: campaign.title, scenario, narrator, knowledge, replaceLinks, transcript };
  });

  return {
    overview: (campaignId: string) =>
      Effect.map(open(campaignId), (opened) => opened && toOverview(opened)),
    messages: (campaignId: string, before?: number) =>
      Effect.map(open(campaignId), (opened) => opened && pageBefore(opened.transcript, before)),
    search: Effect.fnUntraced(function* (campaignId: string, query: string) {
      const opened = yield* open(campaignId);
      if (!opened) return null;
      const match = toMatchQuery(query);
      if (match === null) return [];
      const entries = new Map(opened.transcript.map((entry) => [entry.id, entry]));
      const hits = yield* chatStore.searchMessages(match, [...entries.keys()], maxMatches);
      const terms = searchTerms(query.toLowerCase());
      return hits.flatMap((id) => {
        const entry = entries.get(id);
        if (!entry) return [];
        const lower = entry.text.toLowerCase();
        const term = terms.find((candidate) => lower.includes(candidate)) ?? "";
        return [{ index: entry.index, role: entry.role, snippet: snippetAround(entry.text, term) }];
      });
    }),
  };
});
