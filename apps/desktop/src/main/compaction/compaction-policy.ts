import type { ChatKind } from "#bridge/chats.ts";
import {
  campaignSummaryInstructions,
  compactionSettings,
  type CompactionThreshold,
  type RecentLength,
} from "#bridge/compaction.ts";
import type { ModelChoice } from "#bridge/providers.ts";
import type { ReadSetting } from "#main/settings/settings.ts";

export interface CompactionPolicy {
  readonly enabled: boolean;
  readonly threshold: CompactionThreshold;
  readonly recent: RecentLength;
  readonly model: ModelChoice | null;
  readonly instructions: string;
}

const assistantPolicy: CompactionPolicy = {
  enabled: true,
  threshold: "balanced",
  recent: "medium",
  model: null,
  instructions: `You compress the earlier part of a conversation between a user and an AI assistant, so the assistant can continue it without the full transcript. Your summary replaces that transcript.

Keep every fact, decision, name, number, preference, open question and commitment the rest of the conversation may rely on. Drop pleasantries and repetition. Never invent or guess. Write in the transcript's language.`,
};

export const compactionPolicies: Record<ChatKind, (read: ReadSetting) => CompactionPolicy> = {
  campaign: (read) => ({
    enabled: read(compactionSettings.enabled),
    threshold: read(compactionSettings.threshold),
    recent: read(compactionSettings.recent),
    model: read(compactionSettings.model),
    instructions: read(compactionSettings.instructions) ?? campaignSummaryInstructions,
  }),
  assistant: () => assistantPolicy,
};
