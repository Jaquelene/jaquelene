import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Chat } from "#bridge/chats.ts";
import { getScenarioTitle, type Scenario } from "#bridge/scenarios.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import { formatAge } from "#renderer/format-time.ts";
import { minuteClock } from "#renderer/minute-clock.ts";
import { ScenarioCover } from "#renderer/scenarios/scenario-cover.tsx";
import { shelfColumns, shelfColumnsAfterFirst } from "#renderer/shelf/shelf-columns.ts";
import { useStore } from "#renderer/store.ts";

function useExcerpt(chatId: string) {
  const [excerpt, setExcerpt] = useState<string | null>(null);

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
  scenario: Scenario | undefined;
}

export function ResumeBar({ campaign, scenario }: Props) {
  const excerpt = useExcerpt(campaign.id);
  const age = formatAge(useStore(minuteClock) - campaign.updatedAt);
  const link = campaignLink(campaign.id);

  return (
    <section aria-label="Continue playing" className={shelfColumns}>
      <Link {...link} tabIndex={-1} className="relative aspect-video overflow-hidden rounded-xl">
        <ScenarioCover assetId={scenario?.coverId} size="fill" />
      </Link>
      <div
        className={`flex min-w-0 flex-col justify-between gap-3 py-0.5 ${shelfColumnsAfterFirst}`}
      >
        <p className="text-xs text-muted">
          {age === "now" ? "Last played just now" : `Last played ${age} ago`}
        </p>
        {excerpt && (
          <blockquote className="line-clamp-3 font-serif text-lg/relaxed italic">
            {excerpt}
          </blockquote>
        )}
        <div className="flex items-center justify-between gap-4">
          <p className="min-w-0 truncate">
            <span className="font-semibold">{campaign.title}</span>
            {scenario && <span className="text-muted"> · {getScenarioTitle(scenario)}</span>}
          </p>
          <Link
            {...link}
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-accent transition-[gap] hover:gap-2 [&_svg]:size-4"
          >
            Continue
            <HugeiconsIcon icon={ArrowRight01Icon} />
          </Link>
        </div>
      </div>
    </section>
  );
}
