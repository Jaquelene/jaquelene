import { type UsageFilter, UsageRange, UsageSource, type UsageSummary } from "#bridge/usage.ts";
import { createLiveValue, type LiveValue } from "#renderer/backend/live-value.ts";
import { createPreference } from "#renderer/preferences/preference.ts";

export const usageRange = createPreference("usage.range", UsageRange, "thirtyDays");
export const usageSource = createPreference("usage.source", UsageSource, "all");

const summaries = new Map<string, LiveValue<UsageSummary | null>>();

export function getUsage(filter: UsageFilter) {
  const key = `${filter.range} ${filter.source}`;
  const existing = summaries.get(key);
  if (existing) return existing;
  const summary = createLiveValue((backend) => backend.WatchUsage(filter));
  summaries.set(key, summary);
  return summary;
}
