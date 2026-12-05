import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { useScenarioCommands } from "#renderer/scenarios/scenario-commands.ts";
import { createDraftScenario, scenarioLink, scenarios } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenarioId } from "#renderer/scenarios/use-open-scenario-id.ts";
import { useStore } from "#renderer/store.ts";

export function ScenariosSidebar() {
  const navigate = useNavigate();
  const newScenario = useRef<HTMLButtonElement>(null);
  const list = useStore(scenarios) ?? [];
  const commands = useScenarioCommands();
  const openId = useOpenScenarioId();

  return (
    <Nav.Root aria-label="Scenarios">
      <Nav.Item
        render={
          <button
            ref={newScenario}
            type="button"
            onClick={() => void navigate(scenarioLink(createDraftScenario()))}
          />
        }
      >
        <HugeiconsIcon icon={Add01Icon} />
        New scenario
      </Nav.Item>
      <SelectableList
        label="Scenarios"
        showsLabel
        items={list.map((scenario) => ({ id: scenario.id, name: getScenarioTitle(scenario) }))}
        openId={openId}
        getLink={scenarioLink}
        focusWhenEmpty={newScenario}
        commands={commands}
        renderItem={({ id, name }) => ({
          content: (
            <>
              <ScenarioArt
                owner={list.find((scenario) => scenario.id === id) ?? { id, title: name }}
                slot="iconId"
                size="small"
              />
              <span className="truncate">{name}</span>
            </>
          ),
        })}
      />
    </Nav.Root>
  );
}
