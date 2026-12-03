import { useParams } from "@tanstack/react-router";

export function useOpenAgentChatId() {
  return useParams({ strict: false, select: ({ chatId }) => chatId });
}
