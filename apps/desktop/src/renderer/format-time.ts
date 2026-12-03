import { Duration } from "effect";
import { minuteClock } from "#renderer/minute-clock.ts";
import { useStore } from "#renderer/store.ts";

export const second = Duration.toMillis("1 second");
const minute = Duration.toMillis("1 minute");
export const hour = Duration.toMillis("1 hour");
const day = Duration.toMillis("1 day");

const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function formatTime(at: number) {
  return timeFormat.format(at);
}

export function formatDate(at: number) {
  return dateFormat.format(at);
}

export function startOfDay(at: number, offset = 0) {
  const date = new Date(at);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset).getTime();
}

export function useToday() {
  return startOfDay(useStore(minuteClock));
}

export function formatMoment(at: number, today: number) {
  if (at >= today) return `Today, ${formatTime(at)}`;
  if (at >= startOfDay(today, -1)) return `Yesterday, ${formatTime(at)}`;
  return formatDate(at);
}

const durationUnits = [
  ["d", day, Infinity],
  ["h", hour, 24],
  ["m", minute, 60],
  ["s", second, 60],
] as const;

export function formatDuration(ms: number) {
  const counts = durationUnits.map(([suffix, size, within]) => ({
    suffix,
    count: Math.floor(ms / size) % within,
  }));
  const first = counts.findIndex(({ count }) => count > 0);
  if (first === -1) return "<1s";
  return counts
    .slice(first, first + 2)
    .filter(({ count }) => count > 0)
    .map(({ suffix, count }) => `${count}${suffix}`)
    .join(" ");
}

const ageUnits = [
  ["y", 365 * day],
  ["w", 7 * day],
  ["d", day],
  ["h", hour],
  ["m", minute],
] as const;

export function formatAge(ms: number) {
  const unit = ageUnits.find(([, size]) => ms >= size);
  return unit ? `${Math.floor(ms / unit[1])}${unit[0]}` : "now";
}
