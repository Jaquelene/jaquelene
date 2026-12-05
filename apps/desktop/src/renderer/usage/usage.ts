import { ChatKind, supports } from "#bridge/chats.ts";
import type { ProviderId } from "#bridge/providers.ts";
import { type UsageFilter, UsageRange, UsageSource } from "#bridge/usage.ts";
import { createLiveValues } from "#renderer/backend/live-value.ts";
import { createPreference } from "#renderer/preferences/preference.ts";

export const usageRange = createPreference("usage.range", UsageRange, "thirtyDays");
export const usageSource = createPreference("usage.source", UsageSource, "all");

export function isShared(provider: ProviderId) {
  return ChatKind.literals.filter((kind) => supports(kind, provider)).length > 1;
}

export function usageFilter(
  provider: ProviderId,
  range = usageRange.get(),
  source = usageSource.get(),
): UsageFilter {
  return { provider, range, source: isShared(provider) ? source : "all" };
}

export const getUsage = createLiveValues(
  ({ provider, range, source }: UsageFilter) => `${provider} ${range} ${source}`,
  (backend, filter) => backend.WatchUsage(filter),
);
