import { Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { toolInputs } from "#bridge/tool-steps.ts";
import { makeDescribeCampaign } from "#main/campaigns/describe-campaign.ts";
import { ChatStore } from "#main/chats/chat-store.ts";

const ListCampaigns = Tool.make("ListCampaigns", {
  description: "List the user's campaigns with their ids and titles, most recently played first.",
  parameters: Tool.EmptyParams,
  success: Schema.Array(Schema.Struct({ id: Schema.String, title: Schema.String })),
});

const ReadCampaign = Tool.make("ReadCampaign", {
  description: "Read a campaign's documents and its full transcript.",
  parameters: Schema.Struct(toolInputs.ReadCampaign),
  success: Schema.String,
  failure: Schema.String,
  failureMode: "return",
});

export const CampaignToolkit = Toolkit.make(ListCampaigns, ReadCampaign);

export const makeCampaignToolHandlers = Effect.gen(function* () {
  const chatStore = yield* ChatStore;
  const describeCampaign = yield* makeDescribeCampaign;

  return CampaignToolkit.of({
    ListCampaigns: () =>
      Effect.map(chatStore.list, (chats) =>
        chats.flatMap(({ id, kind, title }) => (kind === "campaign" ? [{ id, title }] : [])),
      ),
    ReadCampaign: ({ id }) =>
      Effect.flatMap(describeCampaign(id), (text) =>
        text === null ? Effect.fail("No campaign has this id.") : Effect.succeed(text),
      ),
  });
});
