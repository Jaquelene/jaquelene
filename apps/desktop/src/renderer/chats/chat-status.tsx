import Alert02Icon from "@hugeicons-pro/core-stroke-rounded/Alert02Icon";
import HandIcon from "@hugeicons-pro/core-stroke-rounded/HandIcon";
import PauseCircleIcon from "@hugeicons-pro/core-stroke-rounded/PauseCircleIcon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { Chat } from "#bridge/chats.ts";
import { approvals } from "#renderer/assistant/approvals.ts";
import { replyingChatIds } from "#renderer/chats/chats.ts";
import { useStore } from "#renderer/store.ts";
import { windowFocus } from "#renderer/window-focus.ts";

export type ChatStatus = "replying" | "waiting" | "failed" | "interrupted" | "unread";

function statusOf(
  chat: Chat,
  isWaiting: boolean,
  isReplying: boolean,
  isUnread: boolean,
): ChatStatus | undefined {
  if (isWaiting) return "waiting";
  if (isReplying) return "replying";
  if (chat.lastStatus === "failed" || chat.lastStatus === "interrupted") return chat.lastStatus;
  return isUnread ? "unread" : undefined;
}

export function useChatStatus(openId: string | undefined) {
  const replying = useStore(replyingChatIds) ?? [];
  const pending = useStore(approvals) ?? [];
  const isFocused = useStore(windowFocus);
  return (chat: Chat) => {
    const isWaiting = pending.some((approval) => approval.chatId === chat.id);
    const isUnread = chat.unread && !(isFocused && chat.id === openId);
    return {
      status: statusOf(chat, isWaiting, replying.includes(chat.id), isUnread),
      isEmphasized: isWaiting || isUnread,
      needsAttention: isWaiting || chat.unread,
    };
  };
}

const ring = { cx: 12, cy: 12, r: 7.875, stroke: "currentColor", strokeWidth: 2.25 };

const spinner: IconSvgElement = [
  ["circle", { ...ring, key: "track", opacity: 0.25 }],
  ["circle", { ...ring, key: "arc", pathLength: 4, strokeDasharray: "1 3" }],
];

interface Look {
  icon: IconSvgElement;
  label: string;
  className?: string;
}

const looks: Record<Exclude<ChatStatus, "unread">, Look> = {
  replying: { icon: spinner, label: "Working", className: "motion-safe:animate-spin" },
  waiting: { icon: HandIcon, label: "Needs your OK", className: "text-foreground" },
  failed: { icon: Alert02Icon, label: "Reply failed", className: "text-danger" },
  interrupted: { icon: PauseCircleIcon, label: "Interrupted" },
};

export function ChatStatusMark({ status }: { status: ChatStatus | undefined }) {
  if (!status) return <span className="size-4 shrink-0" />;
  if (status === "unread") {
    return (
      <span role="img" aria-label="Unread" className="grid size-4 shrink-0 place-items-center">
        <span className="size-2 rounded-full bg-accent" />
      </span>
    );
  }
  const { icon, label, className } = looks[status];
  return <HugeiconsIcon icon={icon} role="img" aria-label={label} className={className} />;
}
