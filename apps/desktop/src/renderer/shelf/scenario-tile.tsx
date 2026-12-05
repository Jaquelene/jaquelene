import { Link } from "@tanstack/react-router";
import { getScenarioTitle, type Scenario } from "#bridge/scenarios.ts";
import { ItemContextMenu } from "#renderer/items/item-context-menu.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { useScenarioCommands } from "#renderer/scenarios/scenario-commands.ts";
import { scenarioLink } from "#renderer/scenarios/scenarios.ts";

interface Props {
  scenario: Scenario;
}

interface TileProps extends Props {
  onPlay?: (() => void) | undefined;
}

const tileClassName = "group grid content-start gap-2 text-left outline-none";

export function ScenarioTileCaption({ scenario }: Props) {
  const description = scenario.description.trim();

  return (
    <div className="grid min-w-0 gap-0.5">
      <span className="truncate font-medium">{getScenarioTitle(scenario)}</span>
      {description && <p className="line-clamp-2 text-muted">{description}</p>}
    </div>
  );
}

export function ScenarioTile({ scenario, onPlay }: TileProps) {
  const commands = useScenarioCommands();

  return (
    <ItemContextMenu
      item={{ id: scenario.id, name: getScenarioTitle(scenario) }}
      commands={commands}
      render={
        onPlay ? (
          <button type="button" className={tileClassName} onClick={onPlay} />
        ) : (
          <Link {...scenarioLink(scenario.id)} className={tileClassName} />
        )
      }
    >
      <div className="relative aspect-video overflow-hidden rounded-xl outline-2 outline-offset-2 outline-transparent group-hover:outline-placeholder group-focus-visible:outline-muted group-data-popup-open:outline-placeholder">
        <ScenarioArt owner={scenario} slot="coverId" size="fill" />
      </div>
      <ScenarioTileCaption scenario={scenario} />
    </ItemContextMenu>
  );
}
