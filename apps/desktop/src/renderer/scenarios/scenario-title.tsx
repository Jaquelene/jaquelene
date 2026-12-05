import { getRouteApi, Link } from "@tanstack/react-router";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { scenarioCommands } from "#renderer/scenarios/scenario-commands.ts";
import { scenarioLink } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

const pieceRoute = getRouteApi("/_main/scenarios/$scenarioId/$piece");

export function ScenarioTitle() {
  const scenario = useStore(useOpenScenario());
  const name = getScenarioTitle(scenario);

  return (
    <span className="flex min-w-0 items-center gap-2">
      <ScenarioArt owner={scenario} slot="iconId" size="small" />
      <ItemTitle item={{ id: scenario.id, name }} name={name} commands={scenarioCommands} />
    </span>
  );
}

export function ScenarioPieceTitle() {
  const scenario = useStore(useOpenScenario());
  const { piece } = pieceRoute.useRouteContext();

  return (
    <span className="flex min-w-0 items-center gap-2">
      <ScenarioArt owner={scenario} slot="iconId" size="small" />
      <Link {...scenarioLink(scenario.id)} className="truncate text-muted hover:text-foreground">
        {getScenarioTitle(scenario)}
      </Link>
      <span className="text-muted">/</span>
      <span className="shrink-0">{piece.label}</span>
    </span>
  );
}
