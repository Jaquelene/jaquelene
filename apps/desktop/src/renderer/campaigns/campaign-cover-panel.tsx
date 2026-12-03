import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { assetUrl } from "#bridge/assets.ts";
import { CampaignCover } from "#renderer/campaigns/campaign-cover.tsx";
import {
  chooseCampaignCover,
  setCampaignCover,
  useCampaignCover,
} from "#renderer/campaigns/campaign-covers.ts";

const previewWidth = 320;

interface Props {
  campaignId: string;
}

export function CampaignCoverSummary({ campaignId }: Props) {
  const coverId = useCampaignCover(campaignId);
  return coverId ? <CampaignCover assetId={coverId} size="small" /> : "None";
}

export function CampaignCoverDetails({ campaignId }: Props) {
  const coverId = useCampaignCover(campaignId);
  const choose = () => chooseCampaignCover(campaignId, coverId);

  if (!coverId) {
    return (
      <Button className="justify-self-start" onClick={choose}>
        <HugeiconsIcon icon={Image01Icon} />
        Add cover
      </Button>
    );
  }

  return (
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
  );
}
