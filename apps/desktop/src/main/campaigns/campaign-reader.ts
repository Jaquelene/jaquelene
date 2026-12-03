import { Effect, Schema } from "effect";
import { CampaignDocumentRole } from "#bridge/campaigns.ts";
import { ChatMessage } from "#bridge/chats.ts";
import { createDocumentLinkReplacer, getDocumentName } from "#bridge/documents.ts";
import type { Narrator } from "#bridge/narrators.ts";
import { CampaignDocument, CampaignStore } from "#main/campaigns/campaign-store.ts";
import { ChatStore } from "#main/chats/chat-store.ts";
import { DocumentStore } from "#main/documents/document-store.ts";
import { cutText, maxMatches, snippetAround, toolTextLimit } from "#main/tools/tool-text.ts";

const role = ChatMessage.fields.role;

export const CampaignOverview = Schema.Struct({
  title: Schema.String,
  narrator: Schema.NullOr(
    Schema.Struct({ name: Schema.String, instructions: Schema.String, isCut: Schema.Boolean }),
  ),
  pc: Schema.NullOr(Schema.String),
  documents: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      name: Schema.String,
      role: CampaignDocumentRole,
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

function pageBefore(transcript: readonly TranscriptMessage[], before?: number): TranscriptPage {
  const earlier = transcript.filter(({ index }) => before === undefined || index < before);
  const messages: TranscriptMessage[] = [];
  let room = toolTextLimit;
  for (let at = earlier.length - 1; at >= 0; at--) {
    const message = earlier[at];
    if (!message || (messages.length > 0 && message.text.length > room)) break;
    const { text, isCut } = cutText(message.text, room);
    messages.unshift({ ...message, text, isCut });
    room -= text.length;
  }
  return { messages, hasEarlier: messages.length < earlier.length };
}

interface OpenCampaign {
  readonly title: string;
  readonly narrator: Narrator | null;
  readonly documents: ReadonlyArray<CampaignDocument>;
  readonly replaceLinks: (text: string) => string;
  readonly transcript: ReadonlyArray<TranscriptMessage>;
}

function toOverview({
  title,
  narrator,
  documents,
  replaceLinks,
  transcript,
}: OpenCampaign): CampaignOverview {
  const pc = documents.find(({ role }) => role === "pc");
  let room = toolTextLimit;
  function cut(text: string) {
    const result = cutText(text.trim(), room);
    room -= result.text.length;
    return result;
  }
  const instructions = narrator && cut(narrator.instructions);
  return {
    title,
    narrator: narrator &&
      instructions && {
        name: narrator.name,
        instructions: instructions.text,
        isCut: instructions.isCut,
      },
    pc: pc ? getDocumentName(pc) : null,
    documents: documents.map((document) => ({
      id: document.id,
      name: getDocumentName(document),
      role: document.role,
      ...cut(replaceLinks(document.text)),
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
    const documents = yield* campaignStore.documents(campaignId);
    const replaceLinks = createDocumentLinkReplacer([...documents, ...(yield* documentStore.list)]);
    const transcript = (yield* chatStore.messages(campaignId)).flatMap(({ role, text }, index) =>
      text === "" ? [] : [{ index, role, text: replaceLinks(text).trim(), isCut: false }],
    );
    const narrator = yield* campaignStore.narrator(campaignId);
    return { title: campaign.title, narrator, documents, replaceLinks, transcript };
  });

  return {
    overview: (campaignId: string) =>
      Effect.map(open(campaignId), (opened) => opened && toOverview(opened)),
    messages: (campaignId: string, before?: number) =>
      Effect.map(open(campaignId), (opened) => opened && pageBefore(opened.transcript, before)),
    search: (campaignId: string, query: string) =>
      Effect.map(
        open(campaignId),
        (opened) =>
          opened &&
          opened.transcript
            .filter(({ text }) => text.toLowerCase().includes(query.toLowerCase()))
            .slice(-maxMatches)
            .reverse()
            .map(({ index, role, text }) => ({ index, role, snippet: snippetAround(text, query) })),
      ),
  };
});
