import { Button } from "@jaquelene/ui/button";
import { Item } from "@jaquelene/ui/item";
import { toasts } from "@jaquelene/ui/toast";
import { Link, useNavigate } from "@tanstack/react-router";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { campaignLink } from "#renderer/campaigns/campaigns.ts";
import {
  createScenario,
  playScenario,
  scenarioLink,
  scenarios,
} from "#renderer/scenarios/scenarios.ts";
import { useStore } from "#renderer/store.ts";

export function ScenarioListPage() {
  const navigate = useNavigate();
  const list = useStore(scenarios) ?? [];

  function openNew() {
    createScenario().then(
      (id) => navigate(scenarioLink(id)),
      () => toasts.add({ title: "Couldn’t create the scenario" }),
    );
  }

  function play(scenarioId: string) {
    playScenario(scenarioId).then(
      (campaign) => navigate(campaignLink(campaign.id)),
      () => toasts.add({ title: "Couldn’t start the campaign. Try again." }),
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
                <Link {...scenarioLink(scenario.id)} className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate">{getScenarioTitle(scenario)}</span>
                  {scenario.description.trim() !== "" && (
                    <span className="truncate text-muted">{scenario.description}</span>
                  )}
                </Link>
                <Item.Control>
                  <Button onClick={() => play(scenario.id)}>Play</Button>
                </Item.Control>
              </Item.Root>
            ))}
          </Item.Group>
        )}
      </Item.Sections>
    </ItemPage>
  );
}
