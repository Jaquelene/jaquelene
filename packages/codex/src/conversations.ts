import type { ChatMessage, ChatRequest, Opening, ToolServer } from "@jaquelene/harness";
import { Effect } from "effect";
import type { Connection } from "./connection.ts";
import { closeThread, resumeThread, startThread } from "./threads.ts";

export interface Conversation {
  readonly connection: Connection;
  readonly threadId: string;
}

const toolTimeoutSeconds = 60 * 60;

function toConfig(toolServer: ToolServer | null) {
  const features = { "features.image_generation": false };
  if (!toolServer) return features;
  const { name, url, headers } = toolServer;
  return {
    ...features,
    [`mcp_servers.${name}`]: {
      url,
      http_headers: headers,
      tool_timeout_sec: toolTimeoutSeconds,
      default_tools_approval_mode: "approve",
    },
  };
}

function toItem({ role, text }: ChatMessage) {
  const type = role === "user" ? "input_text" : "output_text";
  return { type: "message", role, content: [{ type, text }] };
}

export const closeConversation = ({ connection, threadId }: Conversation) =>
  closeThread(connection, threadId);

export const startConversation = Effect.fnUntraced(function* (
  connection: Connection,
  { model, toolServer, conversation }: ChatRequest,
  { instructions, history }: Opening,
) {
  const threadId = yield* startThread(
    connection,
    { model, instructions, config: toConfig(toolServer) },
    conversation !== null,
  );
  if (history.length > 0) {
    yield* connection
      .request("thread/inject_items", { threadId, items: history.map(toItem) })
      .pipe(Effect.onError(() => closeThread(connection, threadId)));
  }
  const started: Conversation = { connection, threadId };
  return started;
});

export const resumeConversation = (
  connection: Connection,
  { model, instructions, toolServer }: ChatRequest,
  threadId: string,
) =>
  Effect.map(
    resumeThread(connection, threadId, { model, instructions, config: toConfig(toolServer) }),
    (resumed): Conversation => ({ connection, threadId: resumed }),
  );
