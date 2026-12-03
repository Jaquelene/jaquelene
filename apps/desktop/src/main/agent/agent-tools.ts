import { Effect, Option, Schema, Stream } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { ToolStep } from "#bridge/tool-steps.ts";
import { CampaignToolkit, makeCampaignToolHandlers } from "#main/campaigns/campaign-tools.ts";
import type { ChatTools, ToolResult } from "#main/chats/chat-contexts.ts";
import { DocumentToolkit, makeDocumentToolHandlers } from "#main/documents/document-tools.ts";

const AgentToolkit = Toolkit.merge(DocumentToolkit, CampaignToolkit);
type AgentToolName = keyof typeof AgentToolkit.tools;

const decodeStep = Schema.decodeUnknownOption(ToolStep);
const failedOutput = JSON.stringify({ error: "Couldn’t run this tool. Check its name and input." });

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
  const handlers = { ...(yield* makeDocumentToolHandlers), ...(yield* makeCampaignToolHandlers) };
  const toolkit = yield* Effect.provide(AgentToolkit, AgentToolkit.toLayer(handlers));

  const tools: ChatTools = {
    definitions: Object.values(toolkit.tools).map((tool) => ({
      name: tool.name,
      description: Tool.getDescription(tool) ?? "",
      parameters: Tool.getJsonSchema(tool),
    })),
    run: ({ name, arguments: json }) =>
      Effect.gen(function* () {
        const input: Schema.Json = yield* Effect.try(() => JSON.parse(json.trim() || "{}"));
        const results = yield* toolkit.handle(name as AgentToolName, input);
        const result = yield* Stream.runLast(results);
        const failed = Option.match(result, { onNone: () => true, onSome: (r) => r.isFailure });
        const output = Option.match(result, {
          onNone: () => failedOutput,
          onSome: ({ encodedResult }) => toOutput(encodedResult),
        });
        const toolResult: ToolResult = { output, step: toStep(name, input, failed) };
        return toolResult;
      }).pipe(
        Effect.catch(() =>
          Effect.succeed<ToolResult>({ output: failedOutput, step: toStep(name, null, true) }),
        ),
      ),
  };
  return tools;
});
