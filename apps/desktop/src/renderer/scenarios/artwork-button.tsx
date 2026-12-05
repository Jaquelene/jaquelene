import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import ImageAdd02Icon from "@hugeicons-pro/core-stroke-rounded/ImageAdd02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ArtworkSlot } from "#bridge/scenarios.ts";
import { imagePicker } from "#renderer/assets/image-picker.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import { updateScenario } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

const pillButton =
  "flex items-center gap-1.5 rounded-full px-2.5 py-1 outline-none transition-colors hover:bg-white/15 focus-visible:bg-white/20 [&_svg]:size-4";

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
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="pointer-events-auto flex scale-95 items-center gap-0.5 rounded-full bg-black/40 p-1 text-sm text-white opacity-0 shadow-lg backdrop-blur-md transition duration-150 group-hover/art:scale-100 group-hover/art:opacity-100 has-focus-visible:scale-100 has-focus-visible:opacity-100">
          <button type="button" aria-label={action} className={pillButton} onClick={choose}>
            <HugeiconsIcon icon={ImageAdd02Icon} />
            <span className="@max-[10rem]/art:hidden">{action}</span>
          </button>
          {isSet && (
            <button
              type="button"
              aria-label={`Remove ${name}`}
              className={`${pillButton} px-1.5`}
              onClick={() => updateScenario(openScenario, { [slot]: null })}
            >
              <HugeiconsIcon icon={Cancel01Icon} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
