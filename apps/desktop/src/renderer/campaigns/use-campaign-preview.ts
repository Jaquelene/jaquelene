import { useEffect, useState } from "react";
import type { CampaignPreview, CampaignSetup } from "#bridge/campaigns.ts";
import { callBackend } from "#renderer/backend/client.ts";

export function useCampaignPreview({ scenarioId, firstSceneId, instructionsId }: CampaignSetup) {
  const [preview, setPreview] = useState<CampaignPreview>();

  useEffect(() => {
    const controller = new AbortController();
    const setup = { scenarioId, firstSceneId, instructionsId };
    callBackend((backend) => backend.PreviewCampaign(setup), controller.signal).then(
      setPreview,
      () => {
        if (!controller.signal.aborted) setPreview(undefined);
      },
    );
    return () => controller.abort();
  }, [scenarioId, firstSceneId, instructionsId]);

  return preview;
}
