import { useState } from "react";
import type { ChatStatus } from "#renderer/chats/chat-status.tsx";

const needsYou = "Needs You";
const everythingElse = "Everything Else";
const groupOrder = [needsYou, "Working", everythingElse] as const;
type ChatGroup = (typeof groupOrder)[number];

interface GroupedChat {
  id: string;
  status: ChatStatus | undefined;
  needsAttention: boolean;
  updatedAt: number;
}

interface SortKey {
  group: ChatGroup;
  isWaiting: boolean;
  at: number;
}

function sortKeyOf(chat: GroupedChat, keptId: string | undefined): SortKey {
  const isWorking = chat.status === "replying";
  return {
    group:
      chat.needsAttention || chat.id === keptId ? needsYou : isWorking ? "Working" : everythingElse,
    isWaiting: chat.status === "waiting",
    at: chat.updatedAt,
  };
}

function compare(a: SortKey, b: SortKey) {
  return (
    groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group) ||
    Number(b.isWaiting) - Number(a.isWaiting) ||
    b.at - a.at
  );
}

function keptFor(open: GroupedChat | undefined, keptId: string | undefined) {
  if (!open || open.status === "replying" || open.status === "waiting") return undefined;
  return open.needsAttention || open.id === keptId ? open.id : undefined;
}

export interface ChatHeading {
  title: string;
  count: number | undefined;
}

export function useChatGroups<Chat extends GroupedChat>(
  chats: readonly Chat[],
  openId: string | undefined,
  isHeld: boolean,
) {
  const [keptId, setKeptId] = useState<string>();
  const nextKeptId = keptFor(
    chats.find(({ id }) => id === openId),
    keptId,
  );
  if (nextKeptId !== keptId) setKeptId(nextKeptId);

  const keys = new Map(chats.map((chat) => [chat.id, sortKeyOf(chat, nextKeptId)]));
  const [held, setHeld] = useState<ReadonlyMap<string, SortKey> | null>(null);
  if (isHeld !== (held !== null)) setHeld(isHeld ? keys : null);

  const keyOf = (id: string) => held?.get(id) ?? keys.get(id)!;
  const sorted = chats.toSorted((a, b) => compare(keyOf(a.id), keyOf(b.id)));
  const counts = new Map<ChatGroup, number>();
  for (const { id } of sorted) {
    const { group } = keyOf(id);
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  const isHeaded = counts.size > 1 || !counts.has(everythingElse);

  return {
    chats: sorted,
    headingOf(chat: Chat, previous: Chat | undefined): ChatHeading | undefined {
      const { group } = keyOf(chat.id);
      if (!isHeaded || (previous && keyOf(previous.id).group === group)) return undefined;
      const count = group === everythingElse ? undefined : counts.get(group);
      return { title: group, count };
    },
  };
}
