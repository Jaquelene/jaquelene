import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Link01Icon from "@hugeicons-pro/core-stroke-rounded/Link01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import {
  isSharedPiece,
  scenarioLink,
  scenarioPieceLink,
  scenarioPieces,
  scenarios,
} from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

export function ScenarioSidebar() {
  const scenario = useStore(useOpenScenario());
  const saved = useStore(scenarios) ?? [];

  return (
    <Nav.Root aria-label="Scenario">
      <Nav.Item render={<Link to="/scenarios" />}>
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
        {scenarioPieces.map((piece) => {
          const isWritten = scenario[piece.key] !== null;
          const isShared = isSharedPiece(saved, scenario, piece);
          return (
            <Nav.Item key={piece.slug} render={<Link {...scenarioPieceLink(scenario.id, piece)} />}>
              <HugeiconsIcon icon={piece.icon} />
              <span className="flex-1 truncate">{piece.label}</span>
              {isShared && (
                <>
                  <HugeiconsIcon icon={Link01Icon} className="text-muted" />
                  <span className="sr-only">Shared</span>
                </>
              )}
              <span
                aria-hidden
                className={`size-1.5 rounded-full ${isWritten ? "bg-success" : "ring-1 ring-muted"}`}
              />
              <span className="sr-only">{isWritten ? "Written" : "Empty"}</span>
            </Nav.Item>
          );
        })}
      </Nav.Group>
    </Nav.Root>
  );
}
