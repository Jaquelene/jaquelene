import { toasts } from "@jaquelene/ui/toast";
import type { ChatKind } from "#bridge/chats.ts";
import {
  type CompactionSettings,
  type CompactionThreshold,
  defaultCompactionSettings,
  defaultInstructions,
  type RecentLength,
} from "#bridge/compaction.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import type { Store } from "#renderer/store.ts";

const saved = createLiveValue((backend) => backend.WatchCompactionSettings());

export const loadCompactionSettings = saved.load;

function current() {
  return saved.get() ?? defaultCompactionSettings;
}

function field<Key extends keyof CompactionSettings>(key: Key): Store<CompactionSettings[Key]> {
  return {
    get: () => current()[key],
    subscribe: saved.subscribe,
    set: (value) =>
      void callBackend((backend) =>
        backend.SetCompactionSettings({ settings: { ...current(), [key]: value } }),
      ).catch(() => toasts.add({ title: "Couldn’t change compaction" })),
  };
}

export const compactionEnabled = field("enabled");
export const compactionThreshold = field("threshold");
export const compactionRecent = field("recent");
export const compactionModel = field("model");
export const compactionInstructions = field("instructions");

export function setInstructions(kind: ChatKind, text: string | null) {
  const custom = text?.trim();
  compactionInstructions.set({
    ...compactionInstructions.get(),
    [kind]: custom && custom !== defaultInstructions[kind] ? custom : null,
  });
}

export const chatKindLabels: Record<ChatKind, string> = {
  campaign: "Campaigns",
  agent: "Agent",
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
