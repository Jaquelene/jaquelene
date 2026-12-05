import { byChatKind } from "#bridge/chats.ts";
import { type RecallAmount, recallSettings } from "#bridge/recall.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";

export const recallStores = byChatKind((kind) => ({
  enabled: settingStore(recallSettings[kind].enabled),
  amount: settingStore(recallSettings[kind].amount),
}));

export const amountLabels: Record<RecallAmount, string> = {
  small: "A little",
  medium: "Some",
  large: "A lot",
};
