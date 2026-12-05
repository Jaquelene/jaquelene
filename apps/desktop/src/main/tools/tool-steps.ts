import { diffLines } from "diff";
import { Option, Schema } from "effect";
import { type StepStatus, toolInputs, ToolStep } from "#bridge/steps.ts";
import type { ToolCall } from "#main/providers/chat-provider.ts";

const decodeStep = Schema.decodeUnknownOption(ToolStep);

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

export function describeTool({ id, name, arguments: json }: ToolCall, startedAt: number): ToolStep {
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

export function settleTool(step: ToolStep, value: unknown, failed: boolean): ToolStep {
  const settled = { ...step, status: statusOf(value, failed) };
  return Option.getOrElse(decodeStep({ ...fieldsOf(value), ...settled }), () => settled);
}
