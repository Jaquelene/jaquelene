import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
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

export function ArtworkButton({ slot, label, className, compact = false }: Props) {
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
    <button
      type="button"
      aria-label={`Edit ${name}`}
      className={`group/art relative block overflow-hidden outline-2 -outline-offset-2 outline-transparent hover:outline-placeholder focus-visible:outline-muted ${className}`}
      onClick={choose}
    >
      <ScenarioArt owner={scenario} slot={slot} size="fill" />
      <span className="absolute inset-0 grid place-items-center opacity-0 transition-opacity group-hover/art:opacity-100 group-focus-visible/art:opacity-100">
        <span
          className={`surface-control inline-flex h-7 items-center justify-center gap-1.5 [&_svg]:size-4 ${compact ? "w-7 rounded-full" : "rounded-lg px-2.5"}`}
        >
          <HugeiconsIcon icon={PencilEdit02Icon} />
          {!compact && "Edit"}
        </span>
      </span>
    </button>
  );
}
