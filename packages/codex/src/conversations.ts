import { Effect } from "effect";
import type { Connection } from "./connection.ts";
import { type ChatUsage, noUsage } from "./usage.ts";

export interface ChatMessage {
  readonly role: "user" | "assistant";
  readonly text: string;
}

export interface ToolServer {
  readonly name: string;
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
}

export interface Conversation {
  readonly connection: Connection;
  readonly threadId: string;
  readonly instructions: string;
  readonly toolServer: ToolServer | null;
  readonly history: ReadonlyArray<ChatMessage>;
  readonly totals: ChatUsage;
}

const maxConversations = 20;
const toolTimeoutSeconds = 60 * 60;

function isSameHistory(a: ReadonlyArray<ChatMessage>, b: ReadonlyArray<ChatMessage>) {
  return (
    a.length === b.length &&
    a.every((message, index) => message.role === b[index]?.role && message.text === b[index].text)
  );
}

function toConfig(toolServer: ToolServer | null) {
  if (!toolServer) return null;
  const { name, url, headers } = toolServer;
  return {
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

export function makeConversations() {
  const conversations = new Map<string, Conversation>();

  const close = ({ connection, threadId }: Pick<Conversation, "connection" | "threadId">) =>
    Effect.ignore(connection.request("thread/unsubscribe", { threadId }));

  const take = (id: string) => {
    const conversation = conversations.get(id);
    conversations.delete(id);
    return conversation;
  };

  const keep = (id: string, conversation: Conversation) =>
    Effect.suspend(() => {
      conversations.set(id, conversation);
      const [oldest] = conversations.keys();
      const evicted = conversations.size > maxConversations && oldest ? take(oldest) : undefined;
      return evicted ? close(evicted) : Effect.void;
    });

  const open = Effect.fnUntraced(function* (
    connection: Connection,
    {
      conversationId,
      model,
      instructions,
      toolServer,
    }: Pick<Conversation, "instructions" | "toolServer"> & {
      conversationId: string;
      model: string;
    },
    history: ReadonlyArray<ChatMessage>,
  ) {
    const known = take(conversationId);
    if (
      known?.connection === connection &&
      known.instructions === instructions &&
      known.toolServer?.url === toolServer?.url &&
      isSameHistory(known.history, history)
    ) {
      return { threadId: known.threadId, totals: known.totals };
    }
    if (known) yield* close(known);
    const { thread } = yield* connection.request("thread/start", {
      model,
      cwd: connection.cwd,
      sandbox: "read-only",
      approvalPolicy: "never",
      baseInstructions: instructions,
      config: toConfig(toolServer),
      ephemeral: true,
    });
    if (history.length > 0) {
      yield* connection
        .request("thread/inject_items", { threadId: thread.id, items: history.map(toItem) })
        .pipe(Effect.onError(() => close({ connection, threadId: thread.id })));
    }
    return { threadId: thread.id, totals: noUsage };
  });

  return { open, keep, close };
}
