import { diffLines } from "diff";
import { Effect, Option, Schema, Stream } from "effect";
import { Tool } from "effect/ai";
import { type StepStatus, toolInputs, ToolStep } from "#bridge/steps.ts";
import type { ChatTools, ToolResult } from "#main/chats/chat-briefs.ts";
import type { ToolCall } from "#main/providers/chat-provider.ts";
import { toToolOutput } from "#main/tools/model-output.ts";
import { ToolCaller } from "#main/tools/tool-caller.ts";

const decodeStep = Schema.decodeUnknownOption(ToolStep);
const failedResult: ToolResult = {
  output: JSON.stringify({ error: "Couldn’t run this tool. Check its name and input." }),
  images: [],
  value: null,
  failed: true,
};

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

function statusOf(value: unknown, failed: boolean): StepStatus {
  if (failed) return "failed";
  const outcome =
    typeof value === "object" && value !== null && "outcome" in value && value.outcome;
  return outcome === "declined" || outcome === "blocked" ? outcome : "done";
}

function settle(step: ToolStep, value: unknown, failed: boolean): ToolStep {
  const settled = { ...step, status: statusOf(value, failed) };
  return Option.getOrElse(decodeStep({ ...fieldsOf(value), ...settled }), () => settled);
}

function toOutput(encoded: unknown) {
  return typeof encoded === "string" ? encoded : JSON.stringify(encoded);
}

type HandledCall = Pick<
  Tool.HandlerResult<Tool.Any>,
  "encodedResult" | "modelOutput" | "isFailure"
>;

interface HandledToolkit {
  readonly tools: Readonly<Record<string, Tool.Any>>;
  readonly handle: (
    name: string,
    input: Schema.Json,
  ) => Effect.Effect<Stream.Stream<HandledCall, unknown, ToolCaller>, unknown, ToolCaller>;
}

export function makeToolkitTools({
  tools,
  handle,
}: HandledToolkit): Omit<ChatTools, "server" | "approvals"> {
  return {
    definitions: Object.values(tools).map((tool) => ({
      name: tool.name,
      description: Tool.getDescription(tool) ?? "",
      parameters: Tool.getJsonSchema(tool),
    })),
    run: ({ name, arguments: json }, chatId) =>
      Effect.gen(function* () {
        const input = yield* Effect.try(() => parseInput(json));
        const results = yield* handle(name, input);
        const result = Option.getOrUndefined(yield* Stream.runLast(results));
        if (!result) return failedResult;
        const { encodedResult, isFailure, modelOutput } = result;
        const output = modelOutput
          ? toToolOutput(modelOutput)
          : { output: toOutput(encodedResult), images: [] };
        return { ...output, value: encodedResult, failed: isFailure };
      }).pipe(
        Effect.provideService(ToolCaller, { chatId }),
        Effect.catch(() => Effect.succeed(failedResult)),
      ),
    describe,
    settle,
  };
}
