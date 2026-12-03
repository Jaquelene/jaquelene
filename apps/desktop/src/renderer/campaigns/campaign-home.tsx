import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Kbd } from "@jaquelene/ui/kbd";
import { enterShortcut } from "@jaquelene/ui/keyboard";
import { Link, useNavigate } from "@tanstack/react-router";
import { useId } from "react";
import type { Chat } from "#bridge/chats.ts";
import type { LastPlayedByChat } from "#bridge/statistics.ts";
import { campaignLink, campaigns } from "#renderer/campaigns/campaigns.ts";
import { minuteClock } from "#renderer/minute-clock.ts";
import { formatPlayedAt, lastPlayed } from "#renderer/statistics/last-played.ts";
import { useStore } from "#renderer/store.ts";

const recentLimit = 3;

const artSizes = {
  medium: "size-16 rounded-xl [&_svg]:size-6",
  large: "size-20 rounded-3xl [&_svg]:size-8",
};

function CampaignArt({ size }: { size: keyof typeof artSizes }) {
  return (
    <div
      className={`grid shrink-0 place-items-center bg-linear-to-br from-accent/50 to-control text-foreground ${artSizes[size]}`}
    >
      <HugeiconsIcon icon={CompassIcon} />
    </div>
  );
}

export function CampaignHome() {
  const playedAt = useStore(lastPlayed) ?? {};
  const [latest, ...others] = (useStore(campaigns) ?? []).toSorted(
    (a, b) => (playedAt[b.id] ?? 0) - (playedAt[a.id] ?? 0),
  );

  return (
    <div className="grid h-full place-items-center p-6">
      {latest ? (
        <div className="grid w-full max-w-lg gap-5">
          <ContinueCard campaign={latest} playedAt={playedAt[latest.id]} />
          <Button
            nativeButton={false}
            render={<Link to="/campaigns/new" />}
            className="justify-self-start"
          >
            <HugeiconsIcon icon={Add01Icon} />
            New campaign
          </Button>
          {others.length > 0 && (
            <RecentCampaigns recent={others.slice(0, recentLimit)} playedAt={playedAt} />
          )}
        </div>
      ) : (
        <FirstCampaign />
      )}
    </div>
  );
}

function ContinueCard({ campaign, playedAt }: { campaign: Chat; playedAt: number | undefined }) {
  const navigate = useNavigate();
  const now = useStore(minuteClock);

  return (
    <div className="surface-raised flex items-center gap-4 rounded-2xl p-4">
      <CampaignArt size="medium" />
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-base font-semibold text-foreground">{campaign.title}</h2>
        {playedAt !== undefined && (
          <p className="text-muted">Played {formatPlayedAt(playedAt, now)}</p>
        )}
      </div>
      <Button variant="accent" autoFocus onClick={() => void navigate(campaignLink(campaign.id))}>
        Continue
        <Kbd shortcut={enterShortcut} />
      </Button>
    </div>
  );
}

function RecentCampaigns({ recent, playedAt }: { recent: Chat[]; playedAt: LastPlayedByChat }) {
  const now = useStore(minuteClock);
  const labelId = useId();

  return (
    <section aria-labelledby={labelId}>
      <h2 id={labelId} className="px-2.5 pb-1 text-muted">
        Recent
      </h2>
      <ul className="grid gap-px">
        {recent.map((campaign) => (
          <li key={campaign.id}>
            <Link
              {...campaignLink(campaign.id)}
              className="interactive-quiet flex h-9 items-center gap-2.5 rounded-lg px-2.5 [&_svg]:size-4 [&_svg]:shrink-0"
            >
              <HugeiconsIcon icon={CompassIcon} />
              <span className="min-w-0 flex-1 truncate text-foreground">{campaign.title}</span>
              {playedAt[campaign.id] !== undefined && (
                <span className="inline-block shrink-0 first-letter:uppercase">
                  {formatPlayedAt(playedAt[campaign.id], now)}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FirstCampaign() {
  const navigate = useNavigate();

  return (
    <div className="grid justify-items-center gap-4 text-center">
      <CampaignArt size="large" />
      <div className="grid gap-0.5">
        <h2 className="text-base font-semibold text-foreground">Your first campaign awaits</h2>
        <p className="max-w-80 text-muted">Pick a world and a character, then start playing.</p>
      </div>
      <Button variant="accent" autoFocus onClick={() => void navigate({ to: "/campaigns/new" })}>
        Start your first campaign
        <Kbd shortcut={enterShortcut} />
      </Button>
    </div>
  );
}
