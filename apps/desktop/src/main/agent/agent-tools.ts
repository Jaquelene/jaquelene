import { Effect, Option, Schema, Stream } from "effect";
import { Tool } from "effect/ai";
import { ToolStep } from "#bridge/tool-steps.ts";
import { AgentToolServer } from "#main/agent/agent-tool-server.ts";
import { AgentToolkit } from "#main/agent/agent-toolkit.ts";
import type { ChatTools, ToolResult } from "#main/chats/chat-contexts.ts";
import { Approvals } from "#main/tools/approvals.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";

type AgentToolName = keyof typeof AgentToolkit.tools;

const decodeStep = Schema.decodeUnknownOption(ToolStep);
const failedOutput = JSON.stringify({ error: "Couldn’t run this tool. Check its name and input." });

function parseInput(json: string): Schema.Json {
  return JSON.parse(json.trim() || "{}");
}

function toStep(name: string, input: unknown, failed: boolean): ToolStep {
  const fields = typeof input === "object" ? input : {};
  return Option.getOrElse(decodeStep({ ...fields, _tag: name, failed }), () => ({
    _tag: "UnknownTool" as const,
    name,
    failed,
  }));
}

function toOutput(encoded: unknown) {
  return typeof encoded === "string" ? encoded : JSON.stringify(encoded);
}

export const makeAgentTools = Effect.gen(function* () {
  const server = yield* AgentToolServer;
  const approvals = yield* Approvals;
  const toolkit = yield* AgentToolkit;

  const tools: ChatTools = {
    server,
    definitions: Object.values(toolkit.tools).map((tool) => ({
      name: tool.name,
      description: Tool.getDescription(tool) ?? "",
      parameters: Tool.getJsonSchema(tool),
    })),
    run: ({ name, arguments: json }, chatId) =>
      Effect.gen(function* () {
        const input = yield* Effect.try(() => parseInput(json));
        const results = yield* toolkit.handle(name as AgentToolName, input);
        const result = Option.getOrUndefined(yield* Stream.runLast(results));
        const toolResult: ToolResult = {
          output: result ? toOutput(result.encodedResult) : failedOutput,
          step: toStep(name, input, result?.isFailure ?? true),
        };
        return toolResult;
      }).pipe(
        Effect.provideService(ToolCaller, { chatId }),
        Effect.catch(() =>
          Effect.succeed<ToolResult>({ output: failedOutput, step: toStep(name, null, true) }),
        ),
      ),
    cancel: approvals.cancel,
    describe: ({ name, arguments: json }, failed) => {
      const input = Option.getOrNull(Option.liftThrowable(parseInput)(json));
      return toStep(name, input, failed);
    },
  };
  return tools;
});
