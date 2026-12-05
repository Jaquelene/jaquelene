import type { HarnessEvent, HarnessRequest } from "@jaquelene/harness";
import type { ReplyEvent, ReplyRequest } from "#main/providers/chat-provider.ts";

const toolServerName = "jaquelene";

export function toHarnessRequest({
  chatId,
  model,
  effort,
  instructions,
  messages,
  toolServer,
  session,
}: ReplyRequest): HarnessRequest {
  return {
    conversation: session ? { id: chatId, ...session } : null,
    model,
    effort,
    instructions,
    messages,
    toolServer: toolServer
      ? { name: toolServerName, url: toolServer.url, headers: toolServer.headersFor(chatId) }
      : null,
  };
}

export function toReplyEvents(event: HarnessEvent): ReadonlyArray<ReplyEvent> {
  switch (event._tag) {
    case "ToolStarted":
    case "ToolFinished": {
      if (event.server !== toolServerName) return [];
      const call = { id: event.id, name: event.tool, arguments: event.arguments };
      if (event._tag === "ToolStarted") return [{ _tag: "ToolStarted", call }];
      const { failed, result, tookMs } = event;
      return [{ _tag: "ToolFinished", call, failed, result, tookMs }];
    }
    default:
      return [event];
  }
}
