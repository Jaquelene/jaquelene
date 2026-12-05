import { getScenarioTitle } from "#bridge/scenarios.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { scenarioCommands } from "#renderer/scenarios/scenario-commands.ts";
import { scenarios } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenarioId } from "#renderer/scenarios/use-open-scenario-id.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function ScenarioTitle() {
  const openId = useOpenScenarioId();
  const scenario = useStoreSelection(scenarios, (list) => list?.find(({ id }) => id === openId));
  if (!scenario) return null;
  const name = getScenarioTitle(scenario);
  return <ItemTitle item={{ id: scenario.id, name }} name={name} commands={scenarioCommands} />;
}
