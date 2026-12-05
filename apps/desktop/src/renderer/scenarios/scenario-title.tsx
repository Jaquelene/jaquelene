import { Breadcrumbs } from "@jaquelene/ui/breadcrumbs";
import { getRouteApi, Link } from "@tanstack/react-router";
import { getScenarioTitle, type Scenario } from "#bridge/scenarios.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { PieceOptions } from "#renderer/scenarios/piece-options.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { useScenarioCommands } from "#renderer/scenarios/scenario-commands.ts";
import { scenarioLink, scenarioPieceLink } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

const pieceRoute = getRouteApi("/_main/scenarios/$scenarioId/$piece");

function ScenarioCrumb({ scenario }: { scenario: Scenario }) {
  return (
    <Breadcrumbs.Item render={<Link {...scenarioLink(scenario.id)} />}>
      <ScenarioArt owner={scenario} slot="iconId" size="small" />
      <span className="truncate">{getScenarioTitle(scenario)}</span>
    </Breadcrumbs.Item>
  );
}

export function ScenarioTitle() {
  const scenario = useStore(useOpenScenario());
  const name = getScenarioTitle(scenario);
  const commands = useScenarioCommands();

  return (
    <ItemTitle item={{ id: scenario.id, name }} name={name} commands={commands}>
      <Breadcrumbs.Root>
        <ScenarioCrumb scenario={scenario} />
      </Breadcrumbs.Root>
    </ItemTitle>
  );
}

export function ScenarioPieceTitle() {
  const scenario = useStore(useOpenScenario());
  const { piece } = pieceRoute.useRouteContext();

  return (
    <span className="flex items-center gap-1">
      <Breadcrumbs.Root>
        <ScenarioCrumb scenario={scenario} />
        <Breadcrumbs.Item render={<Link {...scenarioPieceLink(scenario.id, piece)} />}>
          {piece.label}
        </Breadcrumbs.Item>
      </Breadcrumbs.Root>
      <PieceOptions piece={piece} />
    </span>
  );
}
