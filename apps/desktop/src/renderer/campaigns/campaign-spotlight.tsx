import { ScenarioCover } from "#renderer/scenarios/scenario-cover.tsx";

interface Props {
  name: string;
  coverId: string | undefined;
}

export function CampaignSpotlight({ name, coverId }: Props) {
  return (
    <>
      <ScenarioCover assetId={coverId} size="fill" />
      <span className="absolute inset-0 bg-linear-to-t from-canvas/90 to-canvas/10 to-65% transition-opacity group-hover/row:opacity-80" />
      <span className="relative grid min-w-0 px-3 pb-2.5">
        <span className="text-xs tracking-wider text-accent uppercase">Playing</span>
        <span className="truncate text-base font-semibold text-foreground">{name}</span>
      </span>
    </>
  );
}
