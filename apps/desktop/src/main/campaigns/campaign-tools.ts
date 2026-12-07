import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { toolInputs } from "#bridge/steps.ts";
import {
  CampaignOverview,
  makeCampaignReader,
  TranscriptMatch,
  TranscriptPage,
} from "#main/campaigns/campaign-reader.ts";
import { ChatStore } from "#main/chats/chat-store.ts";

const notFound = "No campaign has this id.";

const ListCampaigns = Tool.make("ListCampaigns", {
  description: "List the user's campaigns, most recently played first.",
  parameters: Tool.EmptyParams,
  success: Schema.Array(Schema.Struct({ id: Schema.String, title: Schema.String })),
}).annotate(Tool.Readonly, true);

const ReadCampaign = Tool.make("ReadCampaign", {
  description:
    "Read a campaign's setup and message count. The narrator is a document, shared by the campaigns using it, on how the story is told. Knowledge is documents as they were when attached to a message, with its index, or null until the next message. Long texts are cut, marked by isCut; ReadFile reads a document's current version.",
  parameters: Schema.Struct(toolInputs.ReadCampaign),
  success: CampaignOverview,
  failure: Schema.String,
  failureMode: "return",
}).annotate(Tool.Readonly, true);

const ReadCampaignMessages = Tool.make("ReadCampaignMessages", {
  description:
    "Read a campaign's transcript in pages, newest first. Leave out before for the latest page; to go further back, pass the earliest index you have. hasEarlier tells whether older messages exist.",
  parameters: Schema.Struct(toolInputs.ReadCampaignMessages),
  success: TranscriptPage,
  failure: Schema.String,
  failureMode: "return",
}).annotate(Tool.Readonly, true);

const SearchCampaign = Tool.make("SearchCampaign", {
  description:
    "Search a campaign's transcript by words, best matches first. Returns each match's index and a snippet; read around it with ReadCampaignMessages.",
  parameters: Schema.Struct(toolInputs.SearchCampaign),
  success: Schema.Array(TranscriptMatch),
  failure: Schema.String,
  failureMode: "return",
}).annotate(Tool.Readonly, true);

export const CampaignToolkit = Toolkit.make(
  ListCampaigns,
  ReadCampaign,
  ReadCampaignMessages,
  SearchCampaign,
);

function orNotFound<A>(found: A | null) {
  return found === null ? Effect.fail(notFound) : Effect.succeed(found);
}

export const makeCampaignToolHandlers = Effect.gen(function* () {
  const chatStore = yield* ChatStore;
  const reader = yield* makeCampaignReader;

  return CampaignToolkit.of({
    ListCampaigns: () =>
      Effect.map(chatStore.list, (chats) =>
        chats.flatMap(({ id, kind, title }) => (kind === "campaign" ? [{ id, title }] : [])),
      ),
    ReadCampaign: ({ id }) => Effect.flatMap(reader.overview(id), orNotFound),
    ReadCampaignMessages: ({ id, before }) =>
      Effect.flatMap(reader.messages(id, before), orNotFound),
    SearchCampaign: ({ id, query }) => Effect.flatMap(reader.search(id, query), orNotFound),
  });
});
