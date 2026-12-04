import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";

export function usePlayScenario() {
  const navigate = useNavigate();
  const [isStarting, setIsStarting] = useState(false);

  async function play(scenarioId: string, prepare?: () => Promise<void>) {
    setIsStarting(true);
    try {
      await prepare?.();
      const campaign = await callBackend((backend) => backend.PlayScenario({ scenarioId }));
      await navigate(campaignLink(campaign.id));
    } catch {
      setIsStarting(false);
      toasts.add({ title: "Couldn’t start the campaign. Try again." });
    }
  }

  return { isStarting, play };
}
