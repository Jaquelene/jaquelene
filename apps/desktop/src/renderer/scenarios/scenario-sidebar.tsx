import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { scenarioLink, scenarioPartLink, scenarioParts } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

export function ScenarioSidebar() {
  const scenario = useStore(useOpenScenario());

  return (
    <Nav.Root aria-label="Scenario">
      <Nav.Item render={<Link to="/" />}>
        <HugeiconsIcon icon={ArrowLeft01Icon} />
        All scenarios
      </Nav.Item>
      <Nav.Group>
        <Nav.Item render={<Link {...scenarioLink(scenario.id)} activeOptions={{ exact: true }} />}>
          <ScenarioArt owner={scenario} slot="iconId" size="small" />
          <span className="truncate">{getScenarioTitle(scenario)}</span>
        </Nav.Item>
      </Nav.Group>
      <Nav.Group>
        <Nav.GroupLabel>Story</Nav.GroupLabel>
        {scenarioParts.map((part) => {
          const isWritten = scenario[part.key] !== null;
          return (
            <Nav.Item key={part.slug} render={<Link {...scenarioPartLink(scenario.id, part)} />}>
              <span className="flex-1 truncate">{part.label}</span>
              <span
                aria-label={isWritten ? "Written" : "Empty"}
                className={`size-1.5 rounded-full ${isWritten ? "bg-success" : "ring-1 ring-muted"}`}
              />
            </Nav.Item>
          );
        })}
      </Nav.Group>
    </Nav.Root>
  );
}
