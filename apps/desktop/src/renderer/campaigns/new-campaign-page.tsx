import { usePlayScenario } from "#renderer/scenarios/use-play-scenario.ts";
import { ScenarioShelf } from "#renderer/shelf/scenario-shelf.tsx";

export function NewCampaignPage() {
  const play = usePlayScenario();

  return (
    <ScenarioShelf
      heading="Choose a scenario to play"
      onPlay={(scenarioId) => void play(scenarioId)}
    />
  );
}
