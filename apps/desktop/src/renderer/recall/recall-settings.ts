import type { RecallAmount, RecallSettings } from "#bridge/recall.ts";
import { defaultRecallSettings } from "#bridge/recall.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { createSettingsFields } from "#renderer/preferences/settings-fields.ts";

const saved = createLiveValue((backend) => backend.WatchRecallSettings());

export const loadRecallSettings = saved.load;

const field = createSettingsFields(
  saved,
  defaultRecallSettings,
  (settings: RecallSettings) => callBackend((backend) => backend.SetRecallSettings({ settings })),
  "Couldn’t change recall",
);

export const recallEnabled = field("enabled");
export const recallAmount = field("amount");

export const amountLabels: Record<RecallAmount, string> = {
  small: "A little",
  medium: "Some",
  large: "A lot",
};
