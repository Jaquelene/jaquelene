import { Schema } from "effect";

const nullable = <S extends Schema.Top>(schema: S) => Schema.optionalKey(Schema.NullOr(schema));

export const Message = Schema.fromJsonString(
  Schema.Struct({
    id: Schema.optionalKey(Schema.Union([Schema.Number, Schema.String])),
    method: Schema.optionalKey(Schema.String),
    params: Schema.optionalKey(Schema.Unknown),
    result: Schema.optionalKey(Schema.Unknown),
    error: Schema.optionalKey(Schema.Struct({ message: Schema.String })),
  }),
);

const TokenUsage = Schema.Struct({
  inputTokens: Schema.Number,
  cachedInputTokens: Schema.Number,
  cacheWriteInputTokens: Schema.Number,
  outputTokens: Schema.Number,
  reasoningOutputTokens: Schema.Number,
});

export const TurnError = Schema.Struct({
  message: Schema.String,
  codexErrorInfo: nullable(Schema.Unknown),
});
export type TurnError = typeof TurnError.Type;

export const results = {
  initialize: Schema.Struct({ userAgent: Schema.String }),
  "account/read": Schema.Struct({
    account: Schema.NullOr(Schema.Struct({ type: Schema.String })),
  }),
  "model/list": Schema.Struct({
    data: Schema.Array(
      Schema.Struct({
        model: Schema.String,
        displayName: Schema.String,
        hidden: Schema.Boolean,
        supportedReasoningEfforts: Schema.Array(Schema.Struct({ reasoningEffort: Schema.String })),
        inputModalities: Schema.Array(Schema.String),
      }),
    ),
    nextCursor: nullable(Schema.String),
  }),
  "modelProvider/capabilities/read": Schema.Struct({ imageGeneration: Schema.Boolean }),
  "thread/start": Schema.Struct({ thread: Schema.Struct({ id: Schema.String }) }),
  "thread/resume": Schema.Struct({ thread: Schema.Struct({ id: Schema.String }) }),
  "thread/delete": Schema.Unknown,
  "thread/turns/list": Schema.Struct({
    data: Schema.Array(
      Schema.Struct({
        id: Schema.String,
        items: Schema.Array(Schema.Struct({ type: Schema.String })),
      }),
    ),
    nextCursor: nullable(Schema.String),
  }),
  "thread/revert": Schema.Unknown,
  "thread/inject_items": Schema.Unknown,
  "turn/start": Schema.Struct({ turn: Schema.Struct({ id: Schema.String }) }),
  "turn/interrupt": Schema.Unknown,
  "thread/unsubscribe": Schema.Unknown,
};
export type Method = keyof typeof results;
export type Result<M extends Method> = (typeof results)[M]["Type"];

const Delta = { threadId: Schema.String, delta: Schema.String };

const ToolCall = {
  type: Schema.Literal("mcpToolCall"),
  id: Schema.String,
  server: Schema.String,
  tool: Schema.String,
  arguments: Schema.Unknown,
};

const StartedToolCall = Schema.Struct(ToolCall);
export type StartedToolCall = typeof StartedToolCall.Type;

const FinishedToolCall = Schema.Struct({
  ...ToolCall,
  status: Schema.String,
  durationMs: nullable(Schema.Number),
  result: nullable(
    Schema.Struct({
      content: Schema.Array(Schema.Unknown),
      structuredContent: Schema.optionalKey(Schema.Unknown),
    }),
  ),
});
export type FinishedToolCall = typeof FinishedToolCall.Type;

const ImageGeneration = {
  type: Schema.Literal("imageGeneration"),
  id: Schema.String,
};

const FinishedImageGeneration = Schema.Struct({
  ...ImageGeneration,
  result: Schema.optionalKey(Schema.String),
  savedPath: Schema.optionalKey(Schema.String),
  failure: nullable(Schema.Struct({ type: Schema.String })),
});

export const Notification = Schema.Union([
  Schema.TaggedStruct("item/agentMessage/delta", Delta),
  Schema.TaggedStruct("item/reasoning/summaryTextDelta", Delta),
  Schema.TaggedStruct("item/started", {
    threadId: Schema.String,
    item: Schema.Union([StartedToolCall, Schema.Struct(ImageGeneration)]),
  }),
  Schema.TaggedStruct("item/completed", {
    threadId: Schema.String,
    item: Schema.Union([FinishedToolCall, FinishedImageGeneration]),
  }),
  Schema.TaggedStruct("thread/tokenUsage/updated", {
    threadId: Schema.String,
    turnId: Schema.String,
    tokenUsage: Schema.Struct({
      total: TokenUsage,
      last: TokenUsage,
      modelContextWindow: nullable(Schema.Number),
    }),
  }),
  Schema.TaggedStruct("turn/completed", {
    threadId: Schema.String,
    turn: Schema.Struct({
      status: Schema.String,
      error: nullable(TurnError),
    }),
  }),
  Schema.TaggedStruct("error", {
    threadId: Schema.String,
    error: TurnError,
    willRetry: Schema.Boolean,
  }),
]);
export type Notification = typeof Notification.Type;
