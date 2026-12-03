import { Tooltip } from "@jaquelene/ui/tooltip";
import type { ReactNode } from "react";
import { minuteClock } from "#renderer/minute-clock.ts";
import { useStore } from "#renderer/store.ts";

export const fullTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: "full",
  timeStyle: "short",
});
export const clockTime = new Intl.DateTimeFormat(undefined, { timeStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });
const dayFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const yearFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function useShortTime(at: number) {
  const now = new Date(useStore(minuteClock));
  const date = new Date(at);
  if (date.toDateString() === now.toDateString()) return timeFormat.format(date);
  return (date.getFullYear() === now.getFullYear() ? dayFormat : yearFormat).format(date);
}

interface Props {
  at: number;
  tooltip: string;
  className?: string;
  children: ReactNode;
}

export function Timestamp({ at, tooltip, className, children }: Props) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={<time dateTime={new Date(at).toISOString()} className={className} />}
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Content side="bottom">{tooltip}</Tooltip.Content>
    </Tooltip.Root>
  );
}
