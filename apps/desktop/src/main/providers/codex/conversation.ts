import type { ChatMessage, ChatRequest } from "@jaquelene/codex/client";
import type { RequestMessage } from "#main/providers/chat-provider.ts";

function isChatMessage(message: RequestMessage): message is RequestMessage & {
  readonly role: ChatMessage["role"];
} {
  return message.role !== "system";
}

export function toConversation(
  messages: ReadonlyArray<RequestMessage>,
): Pick<ChatRequest, "instructions" | "messages"> {
  return {
    instructions: messages
      .filter(({ role }) => role === "system")
      .map(({ content }) => content)
      .join("\n\n"),
    messages: messages.filter(isChatMessage).map(({ role, content }) => ({ role, text: content })),
  };
}
