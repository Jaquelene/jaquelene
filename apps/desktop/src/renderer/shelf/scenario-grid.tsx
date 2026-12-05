import type { Scenario } from "#bridge/scenarios.ts";
import { ScenarioTile } from "#renderer/shelf/scenario-tile.tsx";

interface Props {
  scenarios: readonly Scenario[];
  onPlay?: (scenarioId: string) => void;
}

export function ScenarioGrid({ scenarios, onPlay }: Props) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 @3xl:grid-cols-3 @5xl:grid-cols-4">
      {scenarios.map((scenario) => (
        <ScenarioTile
          key={scenario.id}
          scenario={scenario}
          onPlay={onPlay && (() => onPlay(scenario.id))}
        />
      ))}
    </div>
  );
}
