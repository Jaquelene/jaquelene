import PlayIcon from "@hugeicons-pro/core-stroke-rounded/PlayIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { saveDocuments } from "#renderer/documents/documents.ts";
import { isBlankScenario } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { usePlayScenario } from "#renderer/scenarios/use-play-scenario.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function PlayButton() {
  const openScenario = useOpenScenario();
  const isBlank = useStoreSelection(openScenario, isBlankScenario);
  const play = usePlayScenario();

  async function saveAll() {
    await saveDocuments();
    if (openScenario.saveStatus.get() !== "saved") await openScenario.save();
    if (openScenario.saveStatus.get() === "failed") {
      throw new Error("The scenario couldn’t be saved");
    }
  }

  return (
    <TooltipButton
      label="Play"
      className="relative -mt-5.5 size-11 bg-accent text-on-accent shadow-xs [--theme-hover:color-mix(in_oklab,var(--theme-on-accent)_15%,transparent)] ring-4 ring-surface engaged:text-on-accent data-disabled:bg-control data-disabled:text-placeholder data-disabled:opacity-100 [&_svg]:size-5"
      disabled={isBlank}
      onClick={() => void play(openScenario.get().id, saveAll)}
    >
      <HugeiconsIcon icon={PlayIcon} className="[&_path]:fill-current" />
    </TooltipButton>
  );
}
