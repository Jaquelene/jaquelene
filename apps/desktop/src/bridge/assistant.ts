import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { ChangeError, Chat, NewMessage } from "#bridge/chats.ts";
import { ArtworkSlot } from "#bridge/scenarios.ts";

export const AssistantAttachment = Schema.Union([
  Schema.TaggedStruct("File", { id: Schema.String }),
  Schema.TaggedStruct("Campaign", { id: Schema.String }),
  Schema.TaggedStruct("ScenarioArtwork", { scenarioId: Schema.String, slot: ArtworkSlot }),
]);
export type AssistantAttachment = typeof AssistantAttachment.Type;

export class AssistantRpcs extends RpcGroup.make(
  Rpc.make("MessageAssistant", {
    payload: {
      ...NewMessage,
      chatId: Schema.NullOr(Schema.String),
      attachment: Schema.NullOr(AssistantAttachment),
    },
    success: Schema.String,
    error: ChangeError,
  }),
  Rpc.make("WatchAssistantThreads", {
    payload: { attachment: AssistantAttachment },
    success: Schema.Array(Chat),
    stream: true,
  }),
) {}
