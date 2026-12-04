import type { ChatKind } from "#bridge/chats.ts";
import { defaultRecallSettings, type RecallAmount, type RecallSettings } from "#bridge/recall.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { createSettingsFields } from "#renderer/preferences/settings-fields.ts";

function createRecallSettings(kind: ChatKind) {
  const saved = createLiveValue((backend) => backend.WatchRecallSettings({ kind }));
  const field = createSettingsFields(
    saved,
    defaultRecallSettings,
    (settings: RecallSettings) =>
      callBackend((backend) => backend.SetRecallSettings({ kind, settings })),
    "Couldn’t change recall",
  );
  return { load: saved.load, enabled: field("enabled"), amount: field("amount") };
}

export const recallSettings: Record<ChatKind, ReturnType<typeof createRecallSettings>> = {
  campaign: createRecallSettings("campaign"),
  assistant: createRecallSettings("assistant"),
};

export const amountLabels: Record<RecallAmount, string> = {
  small: "A little",
  medium: "Some",
  large: "A lot",
};
