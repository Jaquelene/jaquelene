import Copy01Icon from "@hugeicons-pro/core-stroke-rounded/Copy01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Link } from "@tanstack/react-router";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { scenarioLink, scenarios, scenariosUsing } from "#renderer/scenarios/scenarios.ts";
import { PanelCard } from "#renderer/side-panel/panel-card.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  documentId: string;
  scenarioId?: string;
  onCopy?: () => void;
}

export function ScenarioUses({ documentId, scenarioId, onCopy }: Props) {
  const using = scenariosUsing(useStore(scenarios) ?? [], documentId);
  const isShared = using.some(({ id }) => id !== scenarioId);
  if (!isShared) return null;

  return (
    <PanelCard>
      <section>
        <h3 className="text-muted">Used in</h3>
        <ul className="-mx-2.5 grid">
          {using.map((scenario) => (
            <li key={scenario.id}>
              <Button
                variant="ghost"
                nativeButton={false}
                className="w-full justify-start aria-[current=page]:text-foreground"
                render={<Link {...scenarioLink(scenario.id)} />}
              >
                <ScenarioArt owner={scenario} slot="iconId" size="small" />
                <span className="truncate">{getScenarioTitle(scenario)}</span>
              </Button>
            </li>
          ))}
        </ul>
      </section>
      {onCopy && (
        <>
          <p className="text-muted">Edits here change every scenario above.</p>
          <Button className="justify-self-start" onClick={onCopy}>
            <HugeiconsIcon icon={Copy01Icon} />
            Make a copy for this scenario
          </Button>
        </>
      )}
    </PanelCard>
  );
}
