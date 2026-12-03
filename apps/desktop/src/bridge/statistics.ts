import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const ChatStatistics = Schema.Struct({
  userMessages: Schema.Number,
  assistantMessages: Schema.Number,
  edits: Schema.Number,
  regenerations: Schema.Number,
});
export type ChatStatistics = typeof ChatStatistics.Type;

export class StatisticsRpcs extends RpcGroup.make(
  Rpc.make("WatchChatStatistics", {
    payload: { chatId: Schema.String },
    success: Schema.NullOr(ChatStatistics),
    stream: true,
  }),
) {}
