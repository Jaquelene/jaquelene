import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type ArtworkSlot, artworkSpecs } from "#bridge/scenarios.ts";
import { filePicker } from "#renderer/files/file-picker.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { updateScenario } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  slot: ArtworkSlot;
  className: string;
  compact?: boolean;
}

export function EditableArtwork({ slot, className, compact = false }: Props) {
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const imageId = scenario[slot];
  const name = artworkSpecs[slot].label.toLowerCase();

  function choose() {
    filePicker.openWithPayload({
      kind: "image",
      title: `Choose ${name}`,
      action: `Use as ${name}`,
      selectedId: imageId ?? undefined,
      onPick: ({ id }) => updateScenario(openScenario, { [slot]: id }),
      onRemove: imageId ? () => updateScenario(openScenario, { [slot]: null }) : undefined,
      attachment: { _tag: "ScenarioArtwork", scenarioId: scenario.id, slot },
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
