import type { ToolServer } from "@jaquelene/harness";
import { Data, Effect } from "effect";
import { McpClient, McpProtocol, type McpSchema } from "effect/ai";
import { Base64 } from "effect/encoding";
import type { ModelTool, ModelToolCall } from "./model.ts";

const clientInfo = { name: "jaquelene-api-harness", version: "1.0.0" };
const protocol = McpProtocol.v2025_11_25;

export class ToolServerError extends Data.TaggedError("ToolServerError")<{
  readonly detail: string;
}> {}

interface ToolOutcome {
  readonly output: string;
  readonly images: ReadonlyArray<string>;
  readonly result: unknown;
  readonly failed: boolean;
}

function failure(error: string): ToolOutcome {
  return { output: JSON.stringify({ error }), images: [], result: null, failed: true };
}

const unusableCall = failure("Couldn’t run this tool. Check its name and input.");

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseArguments(json: string) {
  const input = parseJson(json.trim() || "{}");
  return isRecord(input) ? input : null;
}

function toOutcome(
  { content, structuredContent, isError }: McpSchema.CallToolResult,
  failed: boolean,
): ToolOutcome {
  const output = content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n");
  const images = content.flatMap((part) =>
    part.type === "image" ? [`data:${part.mimeType};base64,${Base64.encode(part.data)}`] : [],
  );
  return {
    output,
    images,
    result: structuredContent ?? parseJson(output) ?? output,
    failed: failed || isError === true,
  };
}

export type Tools = Effect.Success<ReturnType<typeof connectTools>>;

export const connectTools = ({ name: server, url, headers }: ToolServer) =>
  Effect.gen(function* () {
    const client = yield* McpClient.make(clientInfo).pipe(
      Effect.provideServiceEffect(McpClient.Transport, McpClient.http({ url, headers, protocol })),
    );
    const listed = yield* client.listTools();
    const byName = new Map(listed.map((tool) => [tool.name, tool]));

    const definitions: ReadonlyArray<ModelTool> = listed.map(
      ({ name, description, inputSchema }) => ({
        name,
        description: description ?? "",
        parameters: inputSchema,
      }),
    );

    const call = ({ name, arguments: json }: ModelToolCall): Effect.Effect<ToolOutcome> => {
      const tool = byName.get(name);
      const input = parseArguments(json);
      if (!tool || !input) return Effect.succeed(unusableCall);
      return client.callTool({ tool, arguments: input }).pipe(
        Effect.map((result) => toOutcome(result, false)),
        Effect.catch(({ reason, message }) =>
          Effect.succeed(
            reason._tag === "ToolError" ? toOutcome(reason.result, true) : failure(message),
          ),
        ),
      );
    };

    return { server, definitions, call };
  }).pipe(Effect.mapError(({ message }) => new ToolServerError({ detail: message })));
