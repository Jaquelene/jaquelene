import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { useNavigate } from "@tanstack/react-router";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import {
  campaigns,
  campaignScenarios,
  useScenarioOfCampaign,
} from "#renderer/campaigns/campaigns.ts";
import { createDraftScenario, scenarioLink, scenarios } from "#renderer/scenarios/scenarios.ts";
import { usePlayScenario } from "#renderer/scenarios/use-play-scenario.ts";
import { ResumeBar } from "#renderer/shelf/resume-bar.tsx";
import { ScenarioTile } from "#renderer/shelf/scenario-tile.tsx";
import { shelfColumns } from "#renderer/shelf/shelf-columns.ts";
import { ShelfIntro } from "#renderer/shelf/shelf-intro.tsx";
import { useStore } from "#renderer/store.ts";
import { useSortedByVisit } from "#renderer/visits.ts";

function countPlays(scenarioIds: Readonly<Record<string, string>>) {
  const counts = new Map<string, number>();
  for (const id of Object.values(scenarioIds)) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

export function ShelfPage() {
  const navigate = useNavigate();
  const [latest] = useSortedByVisit(campaigns);
  const scenarioOf = useScenarioOfCampaign();
  const playCounts = countPlays(useStore(campaignScenarios) ?? {});
  const list = useStore(scenarios) ?? [];
  const { isStarting, play } = usePlayScenario();

  function createScenario() {
    void navigate(scenarioLink(createDraftScenario()));
  }

  return (
    <ScrollArea
      className="h-full"
      contentClassName="@container mx-auto grid max-w-6xl content-start gap-10 px-8 pt-8 pb-24"
      data-scroll-restoration-id={pageScrollId}
    >
      {latest && <ResumeBar campaign={latest} scenario={scenarioOf(latest.id)} />}
      {list.length === 0 ? (
        <ShelfIntro onCreate={createScenario} />
      ) : (
        <section className="grid gap-4">
          <header className="flex items-center justify-between gap-4">
            <div className="grid gap-0.5">
              <h2 className="font-semibold">Scenarios</h2>
              <p className="text-muted">Play one to start a new campaign</p>
            </div>
            <Button onClick={createScenario}>
              <HugeiconsIcon icon={Add01Icon} />
              New scenario
            </Button>
          </header>
          <div className={`${shelfColumns} gap-y-6`}>
            {list.map((scenario) => (
              <ScenarioTile
                key={scenario.id}
                scenario={scenario}
                playCount={playCounts.get(scenario.id) ?? 0}
                isStarting={isStarting}
                onPlay={() => void play(scenario.id)}
              />
            ))}
          </div>
        </section>
      )}
    </ScrollArea>
  );
}
