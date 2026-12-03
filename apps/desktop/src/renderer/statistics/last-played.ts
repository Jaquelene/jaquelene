import { Duration } from "effect";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const lastPlayed = createLiveValue((backend) => backend.WatchLastPlayed());

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const day = Duration.toMillis("1 day");
const units = [
  ["year", 365 * day],
  ["month", 30 * day],
  ["week", 7 * day],
  ["day", day],
  ["hour", Duration.toMillis("1 hour")],
  ["minute", Duration.toMillis("1 minute")],
] as const;

export function formatPlayedAt(playedAt: number, now = Date.now()) {
  const elapsed = now - playedAt;
  const match = units.find(([, size]) => elapsed >= size);
  if (!match) return "just now";
  const [unit, size] = match;
  return relative.format(-Math.floor(elapsed / size), unit);
}
