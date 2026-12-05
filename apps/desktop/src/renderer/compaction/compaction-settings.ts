import { byChatKind } from "#bridge/chats.ts";
import {
  compactionSettings,
  type CompactionThreshold,
  type RecentLength,
} from "#bridge/compaction.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";

export const compactionStores = byChatKind((kind) => {
  const kindSettings = compactionSettings[kind];
  return {
    enabled: settingStore(kindSettings.enabled),
    threshold: settingStore(kindSettings.threshold),
    recent: settingStore(kindSettings.recent),
    model: settingStore(kindSettings.model),
    instructions: settingStore(kindSettings.instructions),
  };
});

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
