import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";

export function usePlayScenario() {
  const navigate = useNavigate();
  const isStarting = useRef(false);

  return async function play(scenarioId: string, prepare?: () => Promise<void>) {
    if (isStarting.current) return;
    isStarting.current = true;
    try {
      await prepare?.();
      const campaign = await callBackend((backend) => backend.PlayScenario({ scenarioId }));
      await navigate(campaignLink(campaign.id));
    } catch {
      isStarting.current = false;
      toasts.add({ title: "Couldn’t start the campaign. Try again." });
    }
  };
}
