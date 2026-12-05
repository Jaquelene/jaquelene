import { defineSetting } from "@jaquelene/settings";
import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { byChatKind, ChangeError, type ChatKind, ChatNotFound } from "#bridge/chats.ts";
import { ModelChoice, ProviderId } from "#bridge/providers.ts";

export const CompactionThreshold = Schema.Literals(["early", "balanced", "late"]);
export type CompactionThreshold = typeof CompactionThreshold.Type;

export const RecentLength = Schema.Literals(["short", "medium", "long"]);
export type RecentLength = typeof RecentLength.Type;

export const compactionSettings = byChatKind((kind) => ({
  enabled: defineSetting({
    key: `${kind}.compaction.enabled`,
    schema: Schema.Boolean,
    default: true,
  }),
  threshold: defineSetting({
    key: `${kind}.compaction.threshold`,
    schema: CompactionThreshold,
    default: "balanced",
  }),
  recent: defineSetting({
    key: `${kind}.compaction.recent`,
    schema: RecentLength,
    default: "medium",
  }),
  model: defineSetting({
    key: `${kind}.compaction.model`,
    schema: Schema.NullOr(ModelChoice),
    default: null,
  }),
  instructions: defineSetting({
    key: `${kind}.compaction.instructions`,
    schema: Schema.NullOr(Schema.String),
    default: null,
  }),
}));

export const CompactionOutcome = Schema.Struct({
  status: Schema.Literals(["done", "failed"]),
  before: Schema.Number,
  after: Schema.Number,
});
export type CompactionOutcome = typeof CompactionOutcome.Type;

export const CompactionTrigger = Schema.Literals(["auto", "manual"]);
export type CompactionTrigger = typeof CompactionTrigger.Type;

export const CompactionRecord = Schema.Struct({
  throughId: Schema.String,
  summary: Schema.String,
  createdAt: Schema.Number,
  trigger: CompactionTrigger,
  covered: Schema.Number,
  tokensBefore: Schema.Number,
  tokensAfter: Schema.Number,
  provider: ProviderId,
  model: Schema.String,
  runId: Schema.NullOr(Schema.String),
});
export type CompactionRecord = typeof CompactionRecord.Type;

export const CompactionActivity = Schema.Union([
  Schema.TaggedStruct("Idle", {}),
  Schema.TaggedStruct("Running", {}),
  Schema.TaggedStruct("Finished", { outcome: CompactionOutcome }),
]);
export type CompactionActivity = typeof CompactionActivity.Type;

export const defaultInstructions: Record<ChatKind, string> = {
  campaign: `You keep the memory of a roleplaying campaign. The user plays a character; the assistant narrates the world and plays everyone else. Your summary replaces the earlier transcript, so the narrator can continue the story without it and never contradict it.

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

Be concrete: keep names, numbers and the exact wording of lines that matter. Never invent or guess.`,
  assistant: `You compress the earlier part of a conversation between a user and an AI assistant, so the assistant can continue it without the full transcript. Your summary replaces that transcript.

Keep every fact, decision, name, number, preference, open question and commitment the rest of the conversation may rely on. Drop pleasantries and repetition. Never invent or guess. Write in the transcript's language.`,
};

export class CompactionRpcs extends RpcGroup.make(
  Rpc.make("GetCompactionOffer", {
    payload: { chatId: Schema.String, choice: ModelChoice },
    success: Schema.NullOr(Schema.Number),
    error: ChatNotFound,
  }),
  Rpc.make("DismissCompactionOffer", { payload: { chatId: Schema.String } }),
  Rpc.make("CompactChat", {
    payload: { chatId: Schema.String, choice: ModelChoice },
    success: Schema.NullOr(CompactionOutcome),
    error: ChangeError,
  }),
  Rpc.make("WatchCompactions", {
    payload: { chatId: Schema.String },
    success: Schema.Array(CompactionRecord),
    stream: true,
  }),
  Rpc.make("WatchCompactionActivity", {
    payload: { chatId: Schema.String },
    success: CompactionActivity,
    stream: true,
  }),
  Rpc.make("EditCompaction", {
    payload: { chatId: Schema.String, throughId: Schema.String, summary: Schema.NonEmptyString },
  }),
  Rpc.make("UndoCompaction", { payload: { chatId: Schema.String, throughId: Schema.String } }),
) {}
