import PlayIcon from "@hugeicons-pro/core-stroke-rounded/PlayIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Chat } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { formatAge } from "#renderer/format-time.ts";
import { minuteClock } from "#renderer/minute-clock.ts";
import { ScenarioCover } from "#renderer/scenarios/scenario-cover.tsx";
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
  coverId: string | null | undefined;
}

export function ResumeBar({ campaign, coverId }: Props) {
  const excerpt = useExcerpt(campaign.id);
  const age = formatAge(useStore(minuteClock) - campaign.updatedAt);

  return (
    <Link
      {...campaignLink(campaign.id)}
      aria-label={`Continue ${campaign.title}`}
      className="surface-panel flex items-center gap-3.5 rounded-xl p-2.5 outline-offset-2 transition-colors engaged:border-placeholder"
    >
      <div className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-lg">
        <ScenarioCover assetId={coverId} size="fill" />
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
      <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-accent px-2.5 text-on-accent [&_svg]:size-4">
        <HugeiconsIcon icon={PlayIcon} />
        Continue
      </span>
    </Link>
  );
}
