import { type UsageFilter, UsageRange, UsageSource } from "#bridge/usage.ts";
import { createLiveValues } from "#renderer/backend/live-value.ts";
import { createPreference } from "#renderer/preferences/preference.ts";

export const usageRange = createPreference("usage.range", UsageRange, "thirtyDays");
export const usageSource = createPreference("usage.source", UsageSource, "all");

export const getUsage = createLiveValues(
  ({ provider, range, source }: UsageFilter) => `${provider} ${range} ${source}`,
  (backend, filter) => backend.WatchUsage(filter),
);
