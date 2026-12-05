import { Button } from "@jaquelene/ui/button";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Chat } from "#bridge/chats.ts";
import type { ArtworkOwner } from "#bridge/scenarios.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { formatAge } from "#renderer/format-time.ts";
import { minuteClock } from "#renderer/minute-clock.ts";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { useStore } from "#renderer/store.ts";

function useExcerpt(chatId: string) {
  const [excerpt, setExcerpt] = useState<string | null>();

  useEffect(() => {
    const controller = new AbortController();
    callBackend((backend) => backend.GetCampaignExcerpt({ chatId }), controller.signal).then(
      setExcerpt,
      () => undefined,
    );
    return () => controller.abort();
  }, [chatId]);

  return excerpt;
}

interface Props {
  campaign: Chat;
  owner: ArtworkOwner;
}

export function ResumeBar({ campaign, owner }: Props) {
  const excerpt = useExcerpt(campaign.id);
  const age = formatAge(useStore(minuteClock) - campaign.updatedAt);
  const link = campaignLink(campaign.id);

  return (
    <section
      aria-label="Continue playing"
      className="surface-raised flex items-center gap-3.5 rounded-xl p-2.5 pr-3.5 transition-colors has-[a:hover]:border-placeholder"
    >
      <Link {...link} tabIndex={-1} className="flex min-w-0 flex-1 items-center gap-3.5">
        <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg">
          <ScenarioArt owner={owner} slot="coverId" size="fill" />
        </div>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p className="flex min-w-0 items-baseline gap-2">
            <span className="truncate font-semibold">{campaign.title}</span>
            <span className="shrink-0 text-muted">{age === "now" ? "just now" : `${age} ago`}</span>
          </p>
          <p className="h-5 truncate text-muted">
            {excerpt === null && "Not started yet"}
            {excerpt && <q className="font-serif italic">{excerpt}</q>}
          </p>
        </div>
      </Link>
      <Button nativeButton={false} render={<Link {...link} />}>
        Continue
      </Button>
    </section>
  );
}
