import { toasts } from "@jaquelene/ui/toast";
import { getDocumentName } from "#bridge/documents.ts";
import { callBackend } from "#renderer/backend/client.ts";
import type { LiveValue } from "#renderer/backend/live-value.ts";
import { DocumentPicker } from "#renderer/campaigns/document-picker.tsx";
import { documents } from "#renderer/documents/documents.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  campaignId: string;
  narratorId: LiveValue<string | null>;
}

function useNarrator(narratorId: LiveValue<string | null>) {
  const selectedId = useStore(narratorId);
  const allDocuments = useStore(documents) ?? [];
  return { allDocuments, narrator: allDocuments.find(({ id }) => id === selectedId) };
}

export function CampaignNarratorSummary({ narratorId }: Props) {
  const { narrator } = useNarrator(narratorId);
  return narrator ? getDocumentName(narrator) : "None";
}

export function CampaignNarratorDetails({ campaignId, narratorId }: Props) {
  const { allDocuments, narrator } = useNarrator(narratorId);

  function select(newNarratorId: string | null) {
    callBackend((backend) =>
      backend.SetCampaignNarrator({ chatId: campaignId, narratorId: newNarratorId }),
    ).catch(() => toasts.add({ title: "Couldn’t change the narrator" }));
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted">Changes apply from the next message</span>
      <DocumentPicker
        label="Narrator"
        selected={narrator}
        documents={allDocuments}
        onSelect={select}
      />
    </div>
  );
}
