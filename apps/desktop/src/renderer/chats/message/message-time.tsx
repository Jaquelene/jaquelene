import { Tooltip } from "@jaquelene/ui/tooltip";
import { Fragment, type ReactNode } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { formatDate, formatDuration, formatTime, second } from "#renderer/format-time.ts";

interface TimeProps {
  at: number;
  label: ReactNode;
  isFirst: boolean;
  children: ReactNode;
}

function Time({ at, label, isFirst, children }: TimeProps) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <time
            dateTime={new Date(at).toISOString()}
            className={`px-1 text-xs whitespace-nowrap tabular-nums ${isFirst ? "order-first" : ""}`}
          />
        }
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Content side="bottom">{label}</Tooltip.Content>
    </Tooltip.Root>
  );
}

type Props = Pick<ChatMessage, "role" | "createdAt" | "endedAt" | "waitedMs">;

export function MessageTime({ role, createdAt, endedAt, waitedMs }: Props) {
  const isFirst = role === "user";
  if (endedAt === null) {
    return (
      <Time at={createdAt} label={formatDate(createdAt)} isFirst={isFirst}>
        {formatTime(createdAt)}
      </Time>
    );
  }

  const worked = formatDuration(endedAt - createdAt - waitedMs);
  const details = [
    ["Ended", formatDate(endedAt)],
    ["Worked", worked],
  ];
  if (waitedMs >= second) details.push(["Waited for you", formatDuration(waitedMs)]);

  return (
    <Time
      at={endedAt}
      isFirst={isFirst}
      label={
        <span className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 tabular-nums">
          {details.map(([name, value]) => (
            <Fragment key={name}>
              <span className="text-muted">{name}</span>
              <span>{value}</span>
            </Fragment>
          ))}
        </span>
      }
    >
      {formatTime(endedAt)} · {worked}
    </Time>
  );
}
