import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { scenarios } from "#renderer/scenarios/scenarios.ts";
import { useOpenNewScenario } from "#renderer/scenarios/use-open-new-scenario.ts";
import { ScenarioTile } from "#renderer/shelf/scenario-tile.tsx";
import { ShelfIntro } from "#renderer/shelf/shelf-intro.tsx";
import { useStore } from "#renderer/store.ts";

interface Props {
  heading?: string;
  onPlay?: (scenarioId: string) => void;
}

export function ScenarioShelf({ heading, onPlay }: Props) {
  const openNewScenario = useOpenNewScenario();
  const list = useStore(scenarios) ?? [];

  if (list.length === 0) return <ShelfIntro onCreate={() => void openNewScenario()} />;

  return (
    <ScrollArea
      className="h-full"
      contentClassName="@container mx-auto grid max-w-6xl gap-4 px-8 pt-8 pb-24"
      data-scroll-restoration-id={pageScrollId}
    >
      {heading && <h2 className="font-semibold">{heading}</h2>}
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 @3xl:grid-cols-3 @5xl:grid-cols-4">
        {list.map((scenario) => (
          <ScenarioTile
            key={scenario.id}
            scenario={scenario}
            onPlay={onPlay && (() => onPlay(scenario.id))}
          />
        ))}
      </div>
    </ScrollArea>
  );
}
