import { toasts } from "@jaquelene/ui/toast";
import { imagePicker } from "#renderer/assets/image-picker.tsx";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { useStore } from "#renderer/store.ts";

export const campaignCovers = createLiveValue((backend) => backend.WatchCampaignCovers());

export function useCampaignCover(campaignId: string) {
  return useStore(campaignCovers)?.[campaignId];
}

export function setCampaignCover(chatId: string, assetId: string | null) {
  callBackend((backend) => backend.SetCampaignCover({ chatId, assetId })).catch(() =>
    toasts.add({ title: "Couldn’t change the cover" }),
  );
}

export function chooseCampaignCover(campaignId: string, currentId: string | undefined) {
  imagePicker.openWithPayload({
    title: "Choose cover",
    action: "Use as cover",
    selectedId: currentId,
    onPick: (assetId) => setCampaignCover(campaignId, assetId),
  });
}
