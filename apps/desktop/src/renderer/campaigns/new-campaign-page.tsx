import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { useNavigate } from "@tanstack/react-router";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { createDraftScenario, scenarioLink, scenarios } from "#renderer/scenarios/scenarios.ts";
import { usePlayScenario } from "#renderer/scenarios/use-play-scenario.ts";
import { ScenarioGrid } from "#renderer/shelf/scenario-grid.tsx";
import { ShelfIntro } from "#renderer/shelf/shelf-intro.tsx";
import { useStore } from "#renderer/store.ts";

export function NewCampaignPage() {
  const navigate = useNavigate();
  const list = useStore(scenarios) ?? [];
  const { isStarting, play } = usePlayScenario();

  if (list.length === 0) {
    return <ShelfIntro onCreate={() => void navigate(scenarioLink(createDraftScenario()))} />;
  }

  return (
    <ScrollArea
      className="h-full"
      contentClassName="@container mx-auto grid max-w-6xl gap-4 px-8 pt-8 pb-24"
      data-scroll-restoration-id={pageScrollId}
    >
      <h2 className="font-semibold">Choose a scenario to play</h2>
      <ScenarioGrid
        scenarios={list}
        onPlay={(scenarioId) => {
          if (!isStarting) void play(scenarioId);
        }}
      />
    </ScrollArea>
  );
}
