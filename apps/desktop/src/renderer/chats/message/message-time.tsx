import { Tooltip } from "@jaquelene/ui/tooltip";
import { Fragment, type ReactNode } from "react";
import type { ChatMessage } from "#bridge/chats.ts";
import { formatDate, formatDuration, formatTime, second } from "#renderer/format-time.ts";

interface TimeProps {
  at: number;
  label: ReactNode;
  className?: string;
  children: ReactNode;
}

function Time({ at, label, className, children }: TimeProps) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <time
            dateTime={new Date(at).toISOString()}
            className={`px-1 text-xs whitespace-nowrap tabular-nums ${className ?? ""}`}
          />
        }
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Content side="bottom">{label}</Tooltip.Content>
    </Tooltip.Root>
  );
}

interface Props {
  message: Pick<ChatMessage, "createdAt" | "endedAt" | "waitedMs">;
  className?: string;
}

export function MessageTime({ message: { createdAt, endedAt, waitedMs }, className }: Props) {
  if (endedAt === null) {
    return (
      <Time at={createdAt} label={formatDate(createdAt)} className={className}>
        {formatTime(createdAt)}
      </Time>
    );
  }

  const worked = formatDuration(endedAt - createdAt - waitedMs);
  const details = [
    ["Ended", formatDate(endedAt)],
    ["Worked", worked],
    ...(waitedMs >= second ? [["Waited for you", formatDuration(waitedMs)] as const] : []),
  ] as const;

  return (
    <Time
      at={endedAt}
      className={className}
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
