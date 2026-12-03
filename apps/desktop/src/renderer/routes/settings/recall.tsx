import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { RecallAmount } from "#bridge/recall.ts";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import {
  amountLabels,
  loadRecallSettings,
  recallAmount,
  recallEnabled,
} from "#renderer/recall/recall-settings.ts";
import { useStore } from "#renderer/store.ts";

export const Route = createFileRoute("/settings/recall")({
  staticData: { title: "Recall" },
  preload: false,
  loader: loadRecallSettings,
  component: Recall,
});

function Recall() {
  const enabled = useStore(recallEnabled);

  return (
    <Item.Group>
      <PreferenceSwitchItem
        preference={recallEnabled}
        label="Recall compacted messages"
        description="Before each reply, passages related to your latest message come back from what compaction summarized"
      />
      {enabled && (
        <PreferenceSelectItem
          preference={recallAmount}
          label="How much to recall"
          description="More brings back more detail, but each reply costs more"
          options={RecallAmount.literals}
          getLabel={(amount) => amountLabels[amount]}
        />
      )}
    </Item.Group>
  );
}
