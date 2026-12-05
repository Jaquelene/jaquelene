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
}

export function ScenarioTile({ scenario, playCount }: Props) {
  const description = scenario.description.trim();

  return (
    <Link {...scenarioLink(scenario.id)} className="group grid content-start gap-2 outline-none">
      <div className="relative aspect-video overflow-hidden rounded-xl outline-2 outline-offset-2 outline-transparent group-hover:outline-placeholder group-focus-visible:outline-muted">
        <ScenarioCover assetId={scenario.coverId} size="fill" />
      </div>
      <div className="grid min-w-0 gap-0.5">
        <span className="truncate font-medium">{getScenarioTitle(scenario)}</span>
        {description && <p className="line-clamp-2 text-muted">{description}</p>}
        <span className="text-xs text-muted">{describePlays(playCount)}</span>
      </div>
    </Link>
  );
}
