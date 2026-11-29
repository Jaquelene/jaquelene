import { useParams } from "@tanstack/react-router";

export function useOpenChatId() {
  return useParams({ strict: false, select: ({ chatId }) => chatId });
}
