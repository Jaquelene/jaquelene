import { byChatKind } from "#bridge/chats.ts";
import {
  compactionSettings,
  type CompactionThreshold,
  type RecentLength,
} from "#bridge/compaction.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";

export const compactionStores = byChatKind((kind) => {
  const setting = compactionSettings[kind];
  return {
    enabled: settingStore(setting.enabled),
    threshold: settingStore(setting.threshold),
    recent: settingStore(setting.recent),
    model: settingStore(setting.model),
    instructions: settingStore(setting.instructions),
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
