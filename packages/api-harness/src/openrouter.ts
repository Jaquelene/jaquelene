import type { Account } from "@jaquelene/openrouter/account";
import { type ChatChunk, streamChat } from "@jaquelene/openrouter/chat";
import { Effort } from "@jaquelene/openrouter/effort";
import type { RequestError } from "@jaquelene/openrouter/error";
import { Schema, Stream } from "effect";
import type { HttpClient } from "effect/http";
import type { Model, ModelEvent } from "./model.ts";

const isEffort = Schema.is(Effort);

function toModelEvents(chunk: ChatChunk, isFirst: boolean): ReadonlyArray<ModelEvent> {
  const { text, thinking, toolCalls, upstreamProvider, generationId, usage } = chunk;
  return [
    ...(isFirst && (upstreamProvider || generationId)
      ? [{ _tag: "Served" as const, upstreamProvider, generationId }]
      : []),
    ...(thinking ? [{ _tag: "Thinking" as const, text: thinking }] : []),
    ...(text ? [{ _tag: "Text" as const, text }] : []),
    ...toolCalls.map((call) => ({ _tag: "ToolCall" as const, call })),
    ...(usage ? [{ _tag: "Usage" as const, usage }] : []),
  ];
}

export function openRouterModel(account: Account) {
  const model: Model<RequestError, HttpClient.HttpClient> = ({ effort, ...request }) =>
    Stream.suspend(() => {
      let isServed = false;
      return streamChat({ ...account, ...request, effort: isEffort(effort) ? effort : null }).pipe(
        Stream.flatMap((chunk) => {
          const events = toModelEvents(chunk, !isServed);
          isServed ||= events.some(({ _tag }) => _tag === "Served");
          return Stream.fromIterable(events);
        }),
      );
    });
  return model;
}
