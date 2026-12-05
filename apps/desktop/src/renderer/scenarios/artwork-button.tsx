import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import ImageAdd02Icon from "@hugeicons-pro/core-stroke-rounded/ImageAdd02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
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
}

export function ArtworkButton({ slot, label, className }: Props) {
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const isSet = scenario[slot] !== null;
  const name = label.toLowerCase();
  const action = `${isSet ? "Change" : "Choose"} ${name}`;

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
        tabIndex={-1}
        aria-hidden
        className="absolute inset-0 cursor-pointer"
        onClick={choose}
      />
      <div className="absolute inset-0 grid place-items-center pointer-events-none">
        <div className="pointer-events-auto flex gap-1.5 opacity-0 transition-opacity group-hover/art:opacity-100 has-focus-visible:opacity-100">
          <Button aria-label={action} onClick={choose}>
            <HugeiconsIcon icon={ImageAdd02Icon} />
            <span className="@max-[10rem]/art:hidden">{action}</span>
          </Button>
          {isSet && (
            <Button
              aria-label={`Remove ${name}`}
              className="w-7 px-0"
              onClick={() => updateScenario(openScenario, { [slot]: null })}
            >
              <HugeiconsIcon icon={Cancel01Icon} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
