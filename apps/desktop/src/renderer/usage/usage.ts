import { UsageRange } from "#bridge/usage.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { createPreference } from "#renderer/preferences/preference.ts";

export const usageRange = createPreference("usage.range", UsageRange, "thirtyDays");

function watchUsage(range: UsageRange) {
  return createLiveValue((backend) => backend.WatchUsage({ range }));
}

export const usageByRange = {
  sevenDays: watchUsage("sevenDays"),
  thirtyDays: watchUsage("thirtyDays"),
  allTime: watchUsage("allTime"),
};
