import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { ArtworkSlot } from "#bridge/scenarios.ts";
import { imagePicker } from "#renderer/assets/image-picker.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { updateScenario } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

const reveal =
  "opacity-0 transition-opacity group-hover/art:opacity-100 group-has-focus-visible/art:opacity-100";

interface Props {
  slot: ArtworkSlot;
  label: string;
  className: string;
}

export function ArtworkButton({ slot, label, className }: Props) {
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const isSet = scenario[slot] !== null;
  const name = label.toLowerCase();

  function choose() {
    imagePicker.openWithPayload({
      title: `Choose ${name}`,
      action: `Use as ${name}`,
      selectedId: scenario[slot] ?? undefined,
      onPick: ({ id }) => updateScenario(openScenario, { [slot]: id }),
    });
  }

  return (
    <div className={`group/art @container/art relative overflow-hidden ${className}`}>
      <ScenarioArt owner={scenario} slot={slot} size="fill" />
      <button
        type="button"
        aria-label={`${isSet ? "Change" : "Choose"} ${name}`}
        className="absolute inset-0 outline-none transition-colors group-hover/art:bg-black/15"
        onClick={choose}
      />
      <span
        className={`pointer-events-none absolute bottom-2 left-2 rounded-md @max-[8rem]/art:hidden bg-black/50 px-2 py-0.5 text-xs text-white backdrop-blur-sm ${reveal}`}
      >
        {isSet ? `Change ${name}` : `Choose ${name}`}
      </span>
      {isSet && (
        <TooltipButton
          label={`Remove ${name}`}
          className={`absolute top-1.5 right-1.5 bg-black/50 text-white backdrop-blur-sm ${reveal}`}
          onClick={() => updateScenario(openScenario, { [slot]: null })}
        >
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      )}
    </div>
  );
}
