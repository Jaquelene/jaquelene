import { toasts } from "@jaquelene/ui/toast";
import { callBackend } from "#renderer/backend/client.ts";
import type { LiveValue } from "#renderer/backend/live-value.ts";
import { NarratorPicker } from "#renderer/narrators/narrator-picker.tsx";
import { narrators } from "#renderer/narrators/narrators.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  campaignId: string;
  narratorId: LiveValue<string | null>;
}

export function CampaignNarratorSummary({ narratorId }: Props) {
  const selectedId = useStore(narratorId);
  return useStore(narrators)?.find(({ id }) => id === selectedId)?.name ?? "None";
}

export function CampaignNarratorDetails({ campaignId, narratorId }: Props) {
  function select(newNarratorId: string | null) {
    callBackend((backend) =>
      backend.SetCampaignNarrator({ chatId: campaignId, narratorId: newNarratorId }),
    ).catch(() => toasts.add({ title: "Couldn’t change the narrator" }));
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted">Changes apply from the next message</span>
      <NarratorPicker
        label="Narrator"
        selectedId={useStore(narratorId) ?? null}
        onSelect={select}
      />
    </div>
  );
}
