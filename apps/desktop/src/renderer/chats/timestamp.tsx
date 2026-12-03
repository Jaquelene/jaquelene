import { Tooltip } from "@jaquelene/ui/tooltip";
import type { ReactNode } from "react";
import { minuteClock } from "#renderer/minute-clock.ts";
import { useStore } from "#renderer/store.ts";

const fullFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "short" });
const clockFormat = new Intl.DateTimeFormat(undefined, { timeStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });
const dayFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});
const yearFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function formatFull(at: number) {
  return fullFormat.format(at);
}

export function formatClock(at: number) {
  return clockFormat.format(at);
}

function formatShort(at: number, now: number) {
  const date = new Date(at);
  const today = new Date(now);
  if (date.toDateString() === today.toDateString()) return timeFormat.format(date);
  return (date.getFullYear() === today.getFullYear() ? dayFormat : yearFormat).format(date);
}

export function useShortTime(at: number) {
  return formatShort(at, useStore(minuteClock));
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
