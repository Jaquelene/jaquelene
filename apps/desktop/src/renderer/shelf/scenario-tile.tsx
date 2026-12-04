import { Button } from "@jaquelene/ui/button";
import { Link } from "@tanstack/react-router";
import { getScenarioTitle, type Scenario } from "#bridge/scenarios.ts";
import { ScenarioCover } from "#renderer/scenarios/scenario-cover.tsx";
import { scenarioLink } from "#renderer/scenarios/scenarios.ts";

function describePlays(count: number) {
  if (count === 0) return "New";
  return count === 1 ? "Played once" : `Played ${count} times`;
}

interface Props {
  scenario: Scenario;
  playCount: number;
  isStarting: boolean;
  onPlay: () => void;
}

export function ScenarioTile({ scenario, playCount, isStarting, onPlay }: Props) {
  const title = getScenarioTitle(scenario);
  const description = scenario.description.trim();
  const link = scenarioLink(scenario.id);

  return (
    <div className="group/tile relative">
      <Link {...link} className="group/link grid gap-2 outline-none">
        <div className="relative aspect-video overflow-hidden rounded-xl outline-2 outline-offset-2 outline-transparent group-hover/tile:outline-placeholder group-focus-visible/link:outline-muted">
          <ScenarioCover assetId={scenario.coverId} size="fill" />
        </div>
        <div className="grid min-w-0">
          <span className="truncate font-medium">{title}</span>
          <span className="text-muted">{describePlays(playCount)}</span>
        </div>
      </Link>
      <div className="surface-overlay pointer-events-none absolute -inset-x-3 -top-3 z-10 grid scale-95 overflow-hidden rounded-2xl opacity-0 transition duration-150 group-focus-within/tile:pointer-events-auto group-focus-within/tile:scale-100 group-focus-within/tile:opacity-100 group-hover/tile:pointer-events-auto group-hover/tile:scale-100 group-hover/tile:opacity-100 group-hover/tile:delay-300">
        <Link {...link} tabIndex={-1} className="relative aspect-video">
          <ScenarioCover assetId={scenario.coverId} size="fill" />
        </Link>
        <div className="grid gap-1.5 p-3">
          <span className="font-medium">{title}</span>
          {description && <p className="line-clamp-3 text-muted">{description}</p>}
          <div className="mt-1 flex gap-1.5">
            <Button variant="accent" disabled={isStarting} onClick={onPlay}>
              Play
            </Button>
            <Button nativeButton={false} render={<Link {...link} />}>
              Details
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
