import type { UsageRange } from "#bridge/usage.ts";

const dayCounts = { sevenDays: 7, thirtyDays: 30 };
const minMonthCount = 12;

export function getPeriodStarts(range: UsageRange, firstUsedAt: number) {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();

  if (range === "allTime") {
    const first = new Date(firstUsedAt);
    const monthCount = (year - first.getFullYear()) * 12 + month - first.getMonth() + 1;
    const count = Math.max(monthCount, minMonthCount);
    return Array.from({ length: count }, (_, index) =>
      new Date(year, month - count + index + 1).getTime(),
    );
  }

  const count = dayCounts[range];
  const firstDay = today.getDate() - count + 1;
  return Array.from({ length: count }, (_, index) =>
    new Date(year, month, firstDay + index).getTime(),
  );
}
