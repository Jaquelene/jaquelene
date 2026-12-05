import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { ArtworkSlot } from "#bridge/scenarios.ts";
import { imagePicker } from "#renderer/assets/image-picker.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { updateScenario } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  slot: ArtworkSlot;
  label: string;
  className: string;
  compact?: boolean;
}

export function EditableArtwork({ slot, label, className, compact = false }: Props) {
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const assetId = scenario[slot];
  const name = label.toLowerCase();

  function choose() {
    imagePicker.openWithPayload({
      title: `Choose ${name}`,
      action: `Use as ${name}`,
      selectedId: assetId ?? undefined,
      onPick: ({ id }) => updateScenario(openScenario, { [slot]: id }),
      onRemove: assetId ? () => updateScenario(openScenario, { [slot]: null }) : undefined,
    });
  }

  return (
    <div className={`group/art relative overflow-hidden ${className}`}>
      <ScenarioArt owner={scenario} slot={slot} size="fill" />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        className="absolute inset-0"
        onClick={choose}
      />
      <div className="pointer-events-none absolute inset-0 grid place-items-center opacity-0 transition-opacity group-hover/art:opacity-100 has-focus-visible:opacity-100 *:pointer-events-auto">
        {compact ? (
          <TooltipButton label={`Edit ${name}`} className="surface-control" onClick={choose}>
            <HugeiconsIcon icon={PencilEdit02Icon} />
          </TooltipButton>
        ) : (
          <Button aria-label={`Edit ${name}`} onClick={choose}>
            <HugeiconsIcon icon={PencilEdit02Icon} />
            Edit
          </Button>
        )}
      </div>
    </div>
  );
}
