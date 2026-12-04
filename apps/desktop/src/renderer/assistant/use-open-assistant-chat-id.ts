import { useParams } from "@tanstack/react-router";

export function useOpenAssistantChatId() {
  return useParams({ strict: false, select: ({ chatId }) => chatId });
}
