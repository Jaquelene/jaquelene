import type { ArtworkOwner } from "#bridge/scenarios.ts";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";

interface Props {
  name: string;
  owner: ArtworkOwner;
}

export function CampaignSpotlight({ name, owner }: Props) {
  return (
    <>
      <ScenarioArt owner={owner} slot="coverId" size="fill" />
      <span className="absolute inset-0 bg-linear-to-t from-canvas/90 to-canvas/10 to-65% transition-opacity group-hover/row:opacity-80" />
      <span className="relative grid min-w-0 px-3 pb-2.5">
        <span className="text-xs tracking-wider text-accent uppercase">Playing</span>
        <span className="truncate text-base font-semibold text-foreground">{name}</span>
      </span>
    </>
  );
}
