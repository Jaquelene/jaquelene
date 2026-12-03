import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Schema } from "effect";
import { assetUrl } from "#bridge/assets.ts";
import {
  chooseCampaignCover,
  setCampaignCover,
  useCampaignCover,
} from "#renderer/campaigns/campaign-covers.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { PanelCard } from "#renderer/side-panel/panel-card.tsx";

const openPreference = createPreference("campaign.panel.cover", Schema.Boolean, true);
const previewWidth = 320;

export function CampaignCoverCard({ campaignId }: { campaignId: string }) {
  const coverId = useCampaignCover(campaignId);
  const choose = () => chooseCampaignCover(campaignId, coverId);

  return (
    <PanelCard title="Cover" openPreference={openPreference}>
      {coverId ? (
        <>
          <button
            type="button"
            aria-label="Change cover"
            className="overflow-hidden rounded-lg outline-offset-2"
            onClick={choose}
          >
            <img
              src={assetUrl(coverId, previewWidth * window.devicePixelRatio)}
              alt=""
              decoding="async"
              className="aspect-video w-full object-cover"
            />
          </button>
          <div className="flex gap-2">
            <Button onClick={choose}>Change</Button>
            <Button variant="ghost" onClick={() => setCampaignCover(campaignId, null)}>
              Remove
            </Button>
          </div>
        </>
      ) : (
        <Button className="justify-self-start" onClick={choose}>
          <HugeiconsIcon icon={Image01Icon} />
          Add cover
        </Button>
      )}
    </PanelCard>
  );
}
