import { useEffect } from "react";
import { readyChannel } from "#bridge/channel.ts";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { useStore } from "#renderer/store.ts";

function waitForPaint() {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

async function announceReady() {
  await document.fonts.ready;
  await waitForPaint();
  window.postMessage(readyChannel, "*");
}

export function useAnnounceReady() {
  const areCampaignsLoaded = useStore(campaigns) !== undefined;

  useEffect(() => {
    if (areCampaignsLoaded) void announceReady();
  }, [areCampaignsLoaded]);
}
