import { createLiveValues } from "#renderer/backend/live-value.ts";

export const chatKnowledge = createLiveValues(
  (chatId: string) => chatId,
  (backend, chatId) => backend.WatchChatKnowledge({ chatId }),
);

export type LiveChatKnowledge = ReturnType<typeof chatKnowledge>;
