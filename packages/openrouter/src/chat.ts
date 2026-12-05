import { Effect, Schema, Stream } from "effect";
import { Sse } from "effect/encoding";
import { HttpClientRequest } from "effect/http";
import { type Account, providerPreferences } from "./account.ts";
import type { Effort } from "./effort.ts";
import {
  ApiError,
  asRequestError,
  failWithResponse,
  RequestError,
  type RequestErrorReason,
  toRequestError,
} from "./error.ts";
import { toImagePart } from "./image.ts";
import { optional } from "./optional.ts";
import { send } from "./request.ts";
import { ApiUsage, readUsage } from "./usage.ts";

const ToolCallDelta = Schema.Struct({
  index: Schema.Number,
  id: optional(Schema.String),
  function: optional(
    Schema.Struct({ name: optional(Schema.String), arguments: optional(Schema.String) }),
  ),
});

const Delta = Schema.Struct({
  content: optional(Schema.String),
  tool_calls: optional(Schema.Array(ToolCallDelta)),
  reasoning: optional(Schema.String),
  reasoning_details: optional(
    Schema.Array(
      Schema.Struct({ text: optional(Schema.String), summary: optional(Schema.String) }),
    ),
  ),
});

function readThinking({ reasoning, reasoning_details }: typeof Delta.Type) {
  return (
    reasoning ?? reasoning_details?.map(({ text, summary }) => text ?? summary ?? "").join("") ?? ""
  );
}

const Chunk = Schema.fromJsonString(
  Schema.Struct({
    id: optional(Schema.String),
    provider: optional(Schema.String),
    choices: optional(
      Schema.Array(
        Schema.Struct({
          delta: optional(Delta),
          finish_reason: optional(Schema.String),
        }),
      ),
    ),
    usage: optional(ApiUsage),
    error: optional(ApiError),
  }),
);

const reasonsByFinish: Partial<Record<string, RequestErrorReason>> = {
  content_filter: "Blocked",
  error: "Failed",
};

export interface ChatToolCall {
  readonly id: string;
  readonly name: string;
  readonly arguments: string;
}

export interface ChatTool {
  readonly name: string;
  readonly description: string;
  readonly parameters: unknown;
}

export type ChatMessage =
  | { readonly role: "system"; readonly content: string }
  | { readonly role: "user"; readonly content: string; readonly images?: ReadonlyArray<string> }
  | {
      readonly role: "assistant";
      readonly content: string;
      readonly toolCalls?: ReadonlyArray<ChatToolCall>;
    }
  | {
      readonly role: "tool";
      readonly toolCallId: string;
      readonly content: string;
      readonly images?: ReadonlyArray<string>;
    };

export interface ChatRequest extends Account {
  readonly model: string;
  readonly messages: ReadonlyArray<ChatMessage>;
  readonly tools: ReadonlyArray<ChatTool>;
  readonly effort: Effort | null;
  readonly sessionId: string | null;
}

const toolImagesNote = "The images from the tool results above.";

function toApiMessage(message: ChatMessage) {
  switch (message.role) {
    case "user":
      if (!message.images?.length) return { role: "user", content: message.content };
      return {
        role: "user",
        content: [{ type: "text", text: message.content }, ...message.images.map(toImagePart)],
      };
    case "tool":
      return { role: "tool", tool_call_id: message.toolCallId, content: message.content };
    case "assistant":
      if (!message.toolCalls?.length) return { role: "assistant", content: message.content };
      return {
        role: "assistant",
        content: message.content || null,
        tool_calls: message.toolCalls.map(({ id, name, arguments: input }) => ({
          id,
          type: "function",
          function: { name, arguments: input },
        })),
      };
    default:
      return message;
  }
}

function toApiMessages(messages: ReadonlyArray<ChatMessage>) {
  const api: object[] = [];
  let images: string[] = [];
  for (const [index, message] of messages.entries()) {
    api.push(toApiMessage(message));
    if (message.role === "tool") images.push(...(message.images ?? []));
    if (images.length > 0 && messages[index + 1]?.role !== "tool") {
      api.push(toApiMessage({ role: "user", content: toolImagesNote, images }));
      images = [];
    }
  }
  return api;
}

function toApiTool({ name, description, parameters }: ChatTool) {
  return { type: "function", function: { name, description, parameters } };
}

const openStream = Effect.fnUntraced(function* (request: ChatRequest) {
  const response = yield* send(
    HttpClientRequest.post("/chat/completions").pipe(
      HttpClientRequest.bodyJsonUnsafe({
        model: request.model,
        messages: toApiMessages(request.messages),
        ...(request.tools.length > 0 && { tools: request.tools.map(toApiTool) }),
        ...(request.sessionId && { session_id: request.sessionId }),
        ...(request.effort && { reasoning: { effort: request.effort } }),
        stream: true,
        plugins: [{ id: "context-compression", enabled: false }],
        provider: providerPreferences(request),
      }),
    ),
    request.key,
  );
  return response.status === 200 ? response.stream : yield* failWithResponse(response);
});

const readChunk = Effect.fnUntraced(function* (data: string) {
  const chunk = yield* Schema.decodeUnknownEffect(Chunk)(data);
  if (chunk.error) return yield* toRequestError(chunk.error);

  const choice = chunk.choices?.[0];
  return {
    toolCallDeltas: choice?.delta?.tool_calls ?? [],
    text: choice?.delta?.content ?? "",
    thinking: choice?.delta ? readThinking(choice.delta) : "",
    finishReason: choice?.finish_reason ?? null,
    generationId: chunk.id ?? null,
    upstreamProvider: chunk.provider ?? null,
    usage: chunk.usage ? readUsage(chunk.usage) : null,
  };
});

export interface ChatChunk extends Omit<
  Effect.Success<ReturnType<typeof readChunk>>,
  "toolCallDeltas"
> {
  readonly toolCalls: ReadonlyArray<ChatToolCall>;
}

const emptyChunk: ChatChunk = {
  text: "",
  thinking: "",
  finishReason: null,
  generationId: null,
  upstreamProvider: null,
  usage: null,
  toolCalls: [],
};

export function streamChat(request: ChatRequest) {
  return Stream.suspend(() => {
    let finishReason: string | null = null;
    const toolCalls = new Map<number, ChatToolCall>();
    const checkFinish = Effect.suspend(() => {
      const reason = finishReason ? reasonsByFinish[finishReason] : "ConnectionFailed";
      return reason ? new RequestError({ reason }) : Effect.void;
    });
    const finishToolCalls = Stream.suspend(() =>
      toolCalls.size > 0
        ? Stream.succeed({ ...emptyChunk, toolCalls: [...toolCalls.values()] })
        : Stream.empty,
    );

    return Stream.unwrap(openStream(request)).pipe(
      Stream.decodeText,
      Stream.pipeThroughChannel(Sse.decode()),
      Stream.filter(({ data }) => data !== "[DONE]"),
      Stream.mapEffect(({ data }) => readChunk(data)),
      Stream.map(({ toolCallDeltas, ...chunk }): ChatChunk => {
        finishReason ||= chunk.finishReason;
        for (const { index, id, function: call } of toolCallDeltas) {
          const known = toolCalls.get(index) ?? { id: "", name: "", arguments: "" };
          toolCalls.set(index, {
            id: known.id || (id ?? ""),
            name: known.name + (call?.name ?? ""),
            arguments: known.arguments + (call?.arguments ?? ""),
          });
        }
        return { ...chunk, toolCalls: [] };
      }),
      Stream.concat(finishToolCalls),
      Stream.concat(Stream.fromEffectDrain(checkFinish)),
      Stream.mapError(asRequestError),
    );
  });
}
