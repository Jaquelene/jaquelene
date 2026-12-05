import {
  compactionSettings,
  type CompactionThreshold,
  type RecentLength,
} from "#bridge/compaction.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";

export const compactionStores = {
  enabled: settingStore(compactionSettings.enabled),
  threshold: settingStore(compactionSettings.threshold),
  recent: settingStore(compactionSettings.recent),
  model: settingStore(compactionSettings.model),
  instructions: settingStore(compactionSettings.instructions),
};

export const thresholdLabels: Record<CompactionThreshold, string> = {
  early: "Half full",
  balanced: "Mostly full",
  late: "Nearly full",
};

export const recentLabels: Record<RecentLength, string> = {
  short: "Short",
  medium: "Medium",
  long: "Long",
};
