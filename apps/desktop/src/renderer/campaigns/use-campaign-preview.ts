import { useEffect, useState } from "react";
import type { CampaignPreview, CampaignSetup } from "#bridge/campaigns.ts";
import { callBackend } from "#renderer/backend/client.ts";

export function useCampaignPreview(setup: CampaignSetup) {
  const [preview, setPreview] = useState<CampaignPreview>();

  useEffect(() => {
    const controller = new AbortController();
    callBackend((backend) => backend.PreviewCampaign(setup), controller.signal).then(
      setPreview,
      () => {
        if (!controller.signal.aborted) setPreview(undefined);
      },
    );
    return () => controller.abort();
  }, [setup]);

  return preview;
}
