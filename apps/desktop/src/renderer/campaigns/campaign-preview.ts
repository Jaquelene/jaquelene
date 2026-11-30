import { useEffect, useState } from "react";
import type { CampaignPreview, CampaignSetup } from "#bridge/campaigns.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { noteDialog } from "#renderer/notes/note-dialog-state.ts";
import { saveNotes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

export async function loadCampaignPreview(setup: CampaignSetup, signal: AbortSignal) {
  try {
    await saveNotes();
    return await callBackend((backend) => backend.PreviewCampaign(setup), signal);
  } catch {
    return undefined;
  }
}

export function useCampaignPreview(
  { scenarioId, instructionsId, firstSceneId }: CampaignSetup,
  loadedPreview: CampaignPreview | undefined,
) {
  const { isOpen: isEditing } = useStore(noteDialog);
  const [preview, setPreview] = useState(loadedPreview);

  useEffect(() => {
    if (isEditing) return undefined;

    const controller = new AbortController();
    const { signal } = controller;
    void loadCampaignPreview({ scenarioId, instructionsId, firstSceneId }, signal).then(
      (newPreview) => {
        if (!signal.aborted) setPreview(newPreview);
      },
    );
    return () => controller.abort();
  }, [scenarioId, instructionsId, firstSceneId, isEditing]);

  return preview;
}
