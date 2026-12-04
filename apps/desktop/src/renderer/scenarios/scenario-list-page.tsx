import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { toasts } from "@jaquelene/ui/toast";
import { Link, useNavigate } from "@tanstack/react-router";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { ScenarioCover } from "#renderer/scenarios/scenario-cover.tsx";
import { createScenario, scenarioLink, scenarios } from "#renderer/scenarios/scenarios.ts";
import { usePlayScenario } from "#renderer/scenarios/use-play-scenario.ts";
import { useStore } from "#renderer/store.ts";

export function ScenarioListPage() {
  const navigate = useNavigate();
  const list = useStore(scenarios) ?? [];
  const { isStarting, play } = usePlayScenario();

  function openNew() {
    createScenario().then(
      (id) => navigate(scenarioLink(id)),
      () => toasts.add({ title: "Couldn’t create the scenario" }),
    );
  }

  return (
    <ItemPage>
      <Item.Sections>
        <Item.Header className="items-center px-4">
          <Item.Subtitle>Choose a scenario to play, or make a new one</Item.Subtitle>
          <Button variant="accent" autoFocus={list.length === 0} onClick={openNew}>
            New scenario
          </Button>
        </Item.Header>
        {list.length > 0 && (
          <Item.Group>
            {list.map((scenario) => (
              <Item.Root key={scenario.id}>
                <Link
                  {...scenarioLink(scenario.id)}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <ScenarioCover assetId={scenario.coverId ?? undefined} size="small" />
                  <span className="grid min-w-0 gap-0.5">
                    <span className="truncate">{getScenarioTitle(scenario)}</span>
                    {scenario.description.trim() !== "" && (
                      <span className="truncate text-muted">{scenario.description}</span>
                    )}
                  </span>
                </Link>
                <Item.Control>
                  <Button disabled={isStarting} onClick={() => void play(scenario.id)}>
                    Play
                  </Button>
                </Item.Control>
              </Item.Root>
            ))}
          </Item.Group>
        )}
      </Item.Sections>
    </ItemPage>
  );
}
