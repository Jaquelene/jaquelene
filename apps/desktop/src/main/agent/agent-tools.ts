import { diffLines } from "diff";
import { Effect, Option, Schema, Stream } from "effect";
import { Tool } from "effect/ai";
import { toolInputs, ToolStep } from "#bridge/tool-steps.ts";
import { AgentToolServer } from "#main/agent/agent-tool-server.ts";
import { AgentToolkit } from "#main/agent/agent-toolkit.ts";
import type { ChatTools, FinishedStatus, ToolResult } from "#main/chats/chat-contexts.ts";
import type { ToolCall } from "#main/providers/chat-provider.ts";
import { Approvals } from "#main/tools/approvals.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";

type AgentToolName = keyof typeof AgentToolkit.tools;

const decodeStep = Schema.decodeUnknownOption(ToolStep);
const failedOutput = JSON.stringify({ error: "Couldn’t run this tool. Check its name and input." });

function parseInput(json: string): Schema.Json {
  return JSON.parse(json.trim() || "{}");
}

function countLines(before: string, after: string) {
  let added = 0;
  let removed = 0;
  for (const { added: isAdded, removed: isRemoved, count = 0 } of diffLines(before, after)) {
    if (isAdded) added += count;
    if (isRemoved) removed += count;
  }
  return { added, removed };
}

const decodeEdit = Schema.decodeUnknownOption(Schema.Struct(toolInputs.EditDocument));
const decodeCreate = Schema.decodeUnknownOption(Schema.Struct(toolInputs.CreateDocument));

function countChanges(name: string, input: unknown) {
  if (name === "CreateDocument") {
    return Option.match(decodeCreate(input), {
      onNone: () => ({}),
      onSome: ({ text }) => countLines("", text),
    });
  }
  if (name !== "EditDocument") return {};
  return Option.match(decodeEdit(input), {
    onNone: () => ({}),
    onSome: ({ edits }) =>
      edits.reduce(
        (total, { find, replace }) => {
          const { added, removed } = countLines(find, replace);
          return { added: total.added + added, removed: total.removed + removed };
        },
        { added: 0, removed: 0 },
      ),
  });
}

function fieldsOf(input: unknown): object {
  return typeof input === "object" && input !== null && !Array.isArray(input) ? input : {};
}

function describe({ id, name, arguments: json }: ToolCall, startedAt: number): ToolStep {
  const input = Option.getOrNull(Option.liftThrowable(parseInput)(json));
  const progress = { callId: id, status: "running" as const, startedAt, tookMs: null };
  return Option.getOrElse(
    decodeStep({ ...fieldsOf(input), ...countChanges(name, input), ...progress, _tag: name }),
    () => ({ _tag: "UnknownTool" as const, name, ...progress }),
  );
}

function statusOf(result: unknown, failed: boolean): FinishedStatus {
  if (failed) return "failed";
  const outcome =
    typeof result === "object" && result !== null && "outcome" in result && result.outcome;
  return outcome === "declined" || outcome === "blocked" ? outcome : "done";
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
        const toolResult: ToolResult = result
          ? {
              output: toOutput(result.encodedResult),
              status: statusOf(result.encodedResult, result.isFailure),
            }
          : { output: failedOutput, status: "failed" };
        return toolResult;
      }).pipe(
        Effect.provideService(ToolCaller, { chatId }),
        Effect.catch(() => Effect.succeed<ToolResult>({ output: failedOutput, status: "failed" })),
      ),
    describe,
    statusOf,
    cancel: approvals.cancel,
  };
  return tools;
});
