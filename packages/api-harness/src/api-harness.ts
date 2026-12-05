import type { ChatEvent, ChatMessage, ChatRequest, ToolServer } from "@jaquelene/harness";
import { Effect, Stream } from "effect";
import type { Model, ModelMessage, ModelToolCall } from "./model.ts";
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
  messages: ReadonlyArray<ChatMessage>,
): ReadonlyArray<ModelMessage> {
  return [
    ...(instructions === "" ? [] : [{ role: "system" as const, content: instructions }]),
    ...messages.map(({ role, text, images }) =>
      role === "user" ? { role, content: text, images } : { role, content: text },
    ),
  ];
}

function runCall(
  { name: server }: ToolServer,
  tools: Tools,
  call: ModelToolCall,
  results: ModelMessage[],
): Stream.Stream<ChatEvent> {
  const toolCall = { id: call.id, server, tool: call.name, arguments: call.arguments };
  const finish = Effect.gen(function* () {
    const startedAt = Date.now();
    const { output, images, result, failed } = yield* tools.call(call);
    results.push({ role: "tool", toolCallId: call.id, content: output, images });
    const finished: ChatEvent = {
      _tag: "ToolFinished",
      ...toolCall,
      failed,
      result,
      tookMs: Date.now() - startedAt,
    };
    return finished;
  });
  return Stream.concat(
    Stream.succeed<ChatEvent>({ _tag: "ToolStarted", ...toolCall }),
    Stream.fromEffect(finish),
  );
}

export function streamChat<E, R>(model: Model<E, R>, request: ChatRequest) {
  return Stream.unwrap(
    Effect.gen(function* () {
      const { conversation, toolServer } = request;
      const { instructions, messages } = conversation ? yield* conversation.seed : request;
      const tools = toolServer ? yield* connectTools(toolServer) : null;

      const answer = (
        history: ReadonlyArray<ModelMessage>,
        round: number,
      ): Stream.Stream<ChatEvent, E, R> =>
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
            Stream.flatMap((event): Stream.Stream<ChatEvent> => {
              if (event._tag === "ToolCall") calls.push(event.call);
              if (event._tag === "Text") text += event.text;
              return event._tag === "Text" || event._tag === "Thinking"
                ? Stream.succeed(event)
                : Stream.empty;
            }),
          );

          const followUp = Stream.suspend(() => {
            if (!toolServer || !tools || calls.length === 0 || round === maxRounds) {
              return Stream.empty;
            }
            const results: ModelMessage[] = [];
            return Stream.concat(
              Stream.flatMap(Stream.fromIterable(calls), (call) =>
                runCall(toolServer, tools, call, results),
              ),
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
