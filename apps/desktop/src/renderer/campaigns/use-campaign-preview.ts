import { useEffect, useState } from "react";
import type { CampaignPreview, CampaignSetup } from "#bridge/campaigns.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { noteDialog } from "#renderer/notes/note-dialog-state.ts";
import { saveNotes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

export function useCampaignPreview({ scenarioId, instructionsId, firstSceneId }: CampaignSetup) {
  const { isOpen: isEditing } = useStore(noteDialog);
  const [preview, setPreview] = useState<CampaignPreview>();

  useEffect(() => {
    if (isEditing) return undefined;

    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        await saveNotes();
        const setup = { scenarioId, instructionsId, firstSceneId };
        setPreview(await callBackend((backend) => backend.PreviewCampaign(setup), signal));
      } catch {
        if (!signal.aborted) setPreview(undefined);
      }
    }

    void load();
    return () => controller.abort();
  }, [scenarioId, instructionsId, firstSceneId, isEditing]);

  return preview;
}
