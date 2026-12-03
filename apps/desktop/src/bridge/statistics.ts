import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

const Writing = Schema.Struct({ messages: Schema.Number, words: Schema.Number });

export const ChatStatistics = Schema.Struct({
  user: Writing,
  assistant: Writing,
  edits: Schema.Number,
  regenerations: Schema.Number,
  deletions: Schema.Number,
  sessions: Schema.Number,
  playTime: Schema.Number,
  daysPlayed: Schema.Number,
  firstPlayed: Schema.NullOr(Schema.Number),
  lastPlayed: Schema.NullOr(Schema.Number),
});
export type ChatStatistics = typeof ChatStatistics.Type;

export const LastPlayedByChat = Schema.Record(Schema.String, Schema.Number);
export type LastPlayedByChat = typeof LastPlayedByChat.Type;

export class StatisticsRpcs extends RpcGroup.make(
  Rpc.make("WatchChatStatistics", {
    payload: { chatId: Schema.String },
    success: Schema.NullOr(ChatStatistics),
    stream: true,
  }),
  Rpc.make("WatchLastPlayed", { success: LastPlayedByChat, stream: true }),
  Rpc.make("RecordChatOpened", { payload: { chatId: Schema.String } }),
) {}
