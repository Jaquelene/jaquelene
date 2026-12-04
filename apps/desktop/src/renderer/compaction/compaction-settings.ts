import type { ChatKind } from "#bridge/chats.ts";
import {
  type CompactionSettings,
  type CompactionThreshold,
  defaultCompactionSettings,
  type RecentLength,
} from "#bridge/compaction.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { createSettingsFields } from "#renderer/preferences/settings-fields.ts";

function createCompactionSettings(kind: ChatKind) {
  const saved = createLiveValue((backend) => backend.WatchCompactionSettings({ kind }));
  const field = createSettingsFields(
    saved,
    defaultCompactionSettings,
    (settings: CompactionSettings) =>
      callBackend((backend) => backend.SetCompactionSettings({ kind, settings })),
    "Couldn’t change compaction",
  );
  return {
    load: saved.load,
    enabled: field("enabled"),
    threshold: field("threshold"),
    recent: field("recent"),
    model: field("model"),
    instructions: field("instructions"),
  };
}

export const compactionSettings: Record<ChatKind, ReturnType<typeof createCompactionSettings>> = {
  campaign: createCompactionSettings("campaign"),
  assistant: createCompactionSettings("assistant"),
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
