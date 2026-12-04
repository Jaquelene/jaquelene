import { getScenarioTitle } from "#bridge/scenarios.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { deleteScenariosPrompt } from "#renderer/scenarios/delete-scenarios-dialog.tsx";
import { scenarios } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenarioId } from "#renderer/scenarios/use-open-scenario-id.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function ScenarioTitle() {
  const openId = useOpenScenarioId();
  const scenario = useStoreSelection(scenarios, (list) => list?.find(({ id }) => id === openId));
  return (
    scenario && (
      <ItemTitle
        id={scenario.id}
        name={getScenarioTitle(scenario)}
        deletePrompt={deleteScenariosPrompt}
      />
    )
  );
}
