import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import ImageAdd02Icon from "@hugeicons-pro/core-stroke-rounded/ImageAdd02Icon";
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

export function ArtworkButton({ slot, label, className, compact = false }: Props) {
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const isSet = scenario[slot] !== null;
  const name = label.toLowerCase();
  const action = isSet ? "Change" : "Add";

  function choose() {
    imagePicker.openWithPayload({
      title: `Choose ${name}`,
      action: `Use as ${name}`,
      selectedId: scenario[slot] ?? undefined,
      onPick: ({ id }) => updateScenario(openScenario, { [slot]: id }),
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
      <div className="absolute inset-0 grid place-items-center pointer-events-none">
        <div className="pointer-events-auto flex gap-1.5 opacity-0 transition-opacity group-hover/art:opacity-100 has-focus-visible:opacity-100">
          {compact ? (
            <TooltipButton label={`${action} ${name}`} className="surface-control" onClick={choose}>
              <HugeiconsIcon icon={ImageAdd02Icon} />
            </TooltipButton>
          ) : (
            <Button onClick={choose}>
              <HugeiconsIcon icon={ImageAdd02Icon} />
              {action}
            </Button>
          )}
          {isSet && (
            <TooltipButton
              label={`Remove ${name}`}
              className="surface-control"
              onClick={() => updateScenario(openScenario, { [slot]: null })}
            >
              <HugeiconsIcon icon={Cancel01Icon} />
            </TooltipButton>
          )}
        </div>
      </div>
    </div>
  );
}
