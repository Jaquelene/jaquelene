import type { HarnessEvent, HarnessMessage, HarnessRequest } from "@jaquelene/harness";
import { Effect, Stream } from "effect";
import type { Model, ModelEvent, ModelMessage, ModelToolCall } from "./model.ts";
import { connectTools, type Tools } from "./tools.ts";

export type {
  Model,
  ModelEvent,
  ModelMessage,
  ModelRequest,
  ModelTool,
  ModelToolCall,
  ModelUsage,
} from "./model.ts";
export { ToolServerError } from "./tools.ts";

const maxRounds = 10;

function toModelMessages(
  instructions: string,
  messages: ReadonlyArray<HarnessMessage>,
): ReadonlyArray<ModelMessage> {
  return [
    ...(instructions === "" ? [] : [{ role: "system" as const, content: instructions }]),
    ...messages.map(({ role, text, images }) =>
      role === "user" ? { role, content: text, images } : { role, content: text },
    ),
  ];
}

type WritingEvent = Extract<ModelEvent, { readonly _tag: "Text" | "Thinking" }>;

function isWriting(event: ModelEvent): event is WritingEvent {
  return event._tag === "Text" || event._tag === "Thinking";
}

function runCall(
  tools: Tools,
  call: ModelToolCall,
  results: ModelMessage[],
): Stream.Stream<HarnessEvent> {
  const toolCall = {
    id: call.id,
    server: tools.server,
    tool: call.name,
    arguments: call.arguments,
  };
  const finish = Effect.gen(function* () {
    const startedAt = Date.now();
    const { output, images, result, failed } = yield* tools.call(call);
    results.push({ role: "tool", toolCallId: call.id, content: output, images });
    const finished: HarnessEvent = {
      _tag: "ToolFinished",
      ...toolCall,
      failed,
      result,
      tookMs: Date.now() - startedAt,
    };
    return finished;
  });
  return Stream.concat(
    Stream.succeed<HarnessEvent>({ _tag: "ToolStarted", ...toolCall }),
    Stream.fromEffect(finish),
  );
}

export function streamChat<E, R>(model: Model<E, R>, request: HarnessRequest) {
  return Stream.unwrap(
    Effect.gen(function* () {
      const { conversation, toolServer } = request;
      const { instructions, messages } = conversation ? yield* conversation.seed : request;
      const tools = toolServer ? yield* connectTools(toolServer) : null;

      const answer = (
        history: ReadonlyArray<ModelMessage>,
        round: number,
      ): Stream.Stream<HarnessEvent, E, R> =>
        Stream.suspend(() => {
          const calls: ModelToolCall[] = [];
          let text = "";
          const written = model({
            model: request.model,
            effort: request.effort,
            sessionId: conversation?.id ?? null,
            messages: history,
            tools: tools?.definitions ?? [],
          }).pipe(
            Stream.tap((event) =>
              Effect.sync(() => {
                if (event._tag === "ToolCall") calls.push(event.call);
                if (event._tag === "Text") text += event.text;
              }),
            ),
            Stream.filter(isWriting),
          );

          const followUp = Stream.suspend(() => {
            if (!tools || calls.length === 0 || round === maxRounds) return Stream.empty;
            const results: ModelMessage[] = [];
            return Stream.concat(
              Stream.flatMap(Stream.fromIterable(calls), (call) => runCall(tools, call, results)),
              Stream.suspend(() =>
                answer(
                  [...history, { role: "assistant", content: text, toolCalls: calls }, ...results],
                  round + 1,
                ),
              ),
            );
          });

          return Stream.concat(written, followUp);
        });

      return answer(toModelMessages(instructions, messages), 1);
    }),
  );
}
