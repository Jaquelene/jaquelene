import type { RefObject } from "react";
import { CampaignCover } from "#renderer/campaigns/campaign-cover.tsx";
import { campaignCovers } from "#renderer/campaigns/campaign-covers.ts";
import { CampaignSpotlight } from "#renderer/campaigns/campaign-spotlight.tsx";
import { campaignLink, campaigns } from "#renderer/campaigns/campaigns.ts";
import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { useOpenCampaignId } from "#renderer/campaigns/use-open-campaign-id.ts";
import { replyingChatIds } from "#renderer/chats/chats.ts";
import { formatAge } from "#renderer/format-time.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { minuteClock } from "#renderer/minute-clock.ts";
import { useStore } from "#renderer/store.ts";

const spotlightClassName =
  "relative my-1 h-36 items-end overflow-hidden rounded-xl p-0 ring-1 ring-accent/60 aria-[description=Selected]:ring-2 aria-[description=Selected]:ring-foreground/70";

interface Props {
  focusWhenEmpty: RefObject<HTMLElement | null>;
}

export function CampaignList({ focusWhenEmpty }: Props) {
  const list = useStore(campaigns) ?? [];
  const covers = useStore(campaignCovers) ?? {};
  const replying = useStore(replyingChatIds) ?? [];
  const now = useStore(minuteClock);
  const openId = useOpenCampaignId();

  return (
    <SelectableList
      label="Campaigns"
      showsLabel
      items={list.map(({ id, title, updatedAt }) => ({
        id,
        name: title,
        ...(id !== openId && !replying.includes(id) && { detail: formatAge(now - updatedAt) }),
      }))}
      openId={openId}
      getLink={campaignLink}
      focusWhenEmpty={focusWhenEmpty}
      deletePrompt={deleteCampaignsPrompt}
      renderItem={({ id, name }) =>
        id === openId
          ? {
              className: spotlightClassName,
              content: <CampaignSpotlight name={name} coverId={covers[id]} />,
            }
          : {
              content: (
                <>
                  <CampaignCover assetId={covers[id]} size="small" />
                  <span className="truncate">{name}</span>
                </>
              ),
            }
      }
    />
  );
}
