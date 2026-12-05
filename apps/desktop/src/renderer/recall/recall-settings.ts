import { type RecallAmount, recallSettings } from "#bridge/recall.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";

export const recallStores = {
  enabled: settingStore(recallSettings.enabled),
  amount: settingStore(recallSettings.amount),
};

export const amountLabels: Record<RecallAmount, string> = {
  small: "A little",
  medium: "Some",
  large: "A lot",
};
