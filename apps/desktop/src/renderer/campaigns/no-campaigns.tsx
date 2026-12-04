import { Button } from "@jaquelene/ui/button";
import { Kbd } from "@jaquelene/ui/kbd";
import { enterShortcut } from "@jaquelene/ui/keyboard";
import { useNavigate } from "@tanstack/react-router";
import { CampaignCover } from "#renderer/campaigns/campaign-cover.tsx";

export function NoCampaigns() {
  const navigate = useNavigate();

  return (
    <div className="grid h-full place-content-center justify-items-center gap-4 p-6 text-center">
      <CampaignCover assetId={undefined} size="large" />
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
