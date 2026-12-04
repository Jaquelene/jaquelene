import type { Chat } from "#bridge/chats.ts";
import { replyingChatIds } from "#renderer/chats/chats.ts";
import { formatAge } from "#renderer/format-time.ts";
import { minuteClock } from "#renderer/minute-clock.ts";
import { useStore } from "#renderer/store.ts";

export function useChatAge() {
  const now = useStore(minuteClock);
  const replying = useStore(replyingChatIds) ?? [];
  return ({ id, updatedAt }: Chat) =>
    replying.includes(id) ? undefined : formatAge(now - updatedAt);
}
