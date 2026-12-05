import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { useRef } from "react";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { CreateButton } from "#renderer/app-shell/create-button.tsx";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { useScenarioCommands } from "#renderer/scenarios/scenario-commands.ts";
import { scenarioLink, scenarios } from "#renderer/scenarios/scenarios.ts";
import { useOpenNewScenario } from "#renderer/scenarios/use-open-new-scenario.ts";
import { useOpenScenarioId } from "#renderer/scenarios/use-open-scenario-id.ts";
import { useStore } from "#renderer/store.ts";

export function ScenariosSidebar() {
  const openNewScenario = useOpenNewScenario();
  const newScenario = useRef<HTMLButtonElement>(null);
  const list = useStore(scenarios) ?? [];
  const commands = useScenarioCommands();
  const openId = useOpenScenarioId();

  return (
    <>
      <Shell.SidebarHeader title="Scenarios">
        <CreateButton
          ref={newScenario}
          label="New scenario"
          onClick={() => void openNewScenario()}
        />
      </Shell.SidebarHeader>
      <Nav.Root aria-label="Scenarios">
        <SelectableList
          label="Scenarios"
          items={list.map((scenario) => ({
            id: scenario.id,
            name: getScenarioTitle(scenario),
            scenario,
          }))}
          openId={openId}
          getLink={scenarioLink}
          focusWhenEmpty={newScenario}
          commands={commands}
          renderItem={({ name, scenario }) => ({
            content: (
              <>
                <ScenarioArt owner={scenario} slot="iconId" size="small" />
                <span className="truncate">{name}</span>
              </>
            ),
          })}
        />
      </Nav.Root>
    </>
  );
}
