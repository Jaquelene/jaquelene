import { defaultRecallSettings, type RecallAmount, type RecallSettings } from "#bridge/recall.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { createSettingsFields } from "#renderer/preferences/settings-fields.ts";

const saved = createLiveValue((backend) => backend.WatchRecallSettings());
const field = createSettingsFields(
  saved,
  defaultRecallSettings,
  (settings: RecallSettings) => callBackend((backend) => backend.SetRecallSettings({ settings })),
  "Couldn’t change recall",
);

export const recallSettings = {
  load: saved.load,
  enabled: field("enabled"),
  amount: field("amount"),
};

export const amountLabels: Record<RecallAmount, string> = {
  small: "A little",
  medium: "Some",
  large: "A lot",
};
