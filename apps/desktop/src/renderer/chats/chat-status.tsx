import Alert02Icon from "@hugeicons-pro/core-stroke-rounded/Alert02Icon";
import HandIcon from "@hugeicons-pro/core-stroke-rounded/HandIcon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { Chat } from "#bridge/chats.ts";
import { approvals } from "#renderer/assistant/approvals.ts";
import { replyingChatIds } from "#renderer/chats/chats.ts";
import { useStore } from "#renderer/store.ts";

export type ChatStatus = "replying" | "waiting" | "failed";

export function useChatStatus() {
  const replying = useStore(replyingChatIds) ?? [];
  const pending = useStore(approvals) ?? [];
  return ({ id, lastStatus }: Chat): ChatStatus | undefined => {
    if (pending.some((approval) => approval.chatId === id)) return "waiting";
    if (replying.includes(id)) return "replying";
    return lastStatus === "failed" ? "failed" : undefined;
  };
}

const ring = { cx: 12, cy: 12, r: 7.875, stroke: "currentColor", strokeWidth: 2.25 };

const spinner: IconSvgElement = [
  ["circle", { ...ring, key: "track", opacity: 0.25 }],
  ["circle", { ...ring, key: "arc", pathLength: 4, strokeDasharray: "1 3" }],
];

const looks = {
  replying: { icon: spinner, label: "Working", className: "motion-safe:animate-spin" },
  waiting: { icon: HandIcon, label: "Needs your OK", className: "text-foreground" },
  failed: { icon: Alert02Icon, label: "Reply failed", className: "text-danger" },
} satisfies Record<ChatStatus, { icon: IconSvgElement; label: string; className: string }>;

export function ChatStatusMark({ status }: { status: ChatStatus | undefined }) {
  if (!status) return <span className="size-4 shrink-0" />;
  const { icon, label, className } = looks[status];
  return <HugeiconsIcon icon={icon} role="img" aria-label={label} className={className} />;
}
