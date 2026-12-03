import type { ChatMessage, ChatRequest } from "@jaquelene/codex/client";
import type { RequestMessage } from "#main/providers/chat-provider.ts";

function isChatMessage(
  message: RequestMessage,
): message is Extract<RequestMessage, { readonly role: ChatMessage["role"] }> {
  return message.role === "user" || message.role === "assistant";
}

export function toConversation(
  messages: ReadonlyArray<RequestMessage>,
): Pick<ChatRequest, "instructions" | "messages"> {
  return {
    instructions: messages
      .flatMap((message) => (message.role === "system" ? [message.content] : []))
      .join("\n\n"),
    messages: messages.filter(isChatMessage).map(({ role, content }) => ({ role, text: content })),
  };
}
