import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import ImageAdd02Icon from "@hugeicons-pro/core-stroke-rounded/ImageAdd02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { ArtworkSlot, Scenario } from "#bridge/scenarios.ts";
import { imagePicker } from "#renderer/assets/image-picker.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";

const slots: readonly { key: ArtworkSlot; label: string; shape: string }[] = [
  { key: "coverId", label: "Cover", shape: "aspect-video" },
  { key: "bannerId", label: "Banner", shape: "aspect-[3/1]" },
  { key: "iconId", label: "Icon", shape: "aspect-square" },
];

interface Props {
  scenario: Scenario;
  onChange: (slot: ArtworkSlot, assetId: string | null) => void;
}

export function ScenarioArtworkField({ scenario, onChange }: Props) {
  return (
    <div className="grid grid-cols-[16fr_27fr_9fr] items-start gap-3">
      {slots.map(({ key, label, shape }) => {
        const assetId = scenario[key];
        const name = label.toLowerCase();

        function choose() {
          imagePicker.openWithPayload({
            title: `Choose ${name}`,
            action: `Use as ${name}`,
            selectedId: assetId ?? undefined,
            onPick: ({ id }) => onChange(key, id),
          });
        }

        return (
          <div key={key} className="group/slot grid gap-1.5">
            <div className="relative">
              <button
                type="button"
                aria-label={assetId ? `Change ${name}` : `Add ${name}`}
                className={`relative grid w-full place-items-center overflow-hidden rounded-lg outline-2 outline-offset-2 outline-transparent hover:outline-placeholder focus-visible:outline-muted ${shape}`}
                onClick={choose}
              >
                <ScenarioArt owner={scenario} slot={key} size="fill" />
                {!assetId && (
                  <span className="relative grid size-7 place-items-center rounded-full bg-canvas/60 text-foreground backdrop-blur-sm [&_svg]:size-4">
                    <HugeiconsIcon icon={ImageAdd02Icon} />
                  </span>
                )}
              </button>
              {assetId && (
                <TooltipButton
                  label={`Remove ${name}`}
                  className="absolute top-1 right-1 bg-canvas/60 opacity-0 backdrop-blur-sm group-hover/slot:opacity-100 focus-visible:opacity-100"
                  onClick={() => onChange(key, null)}
                >
                  <HugeiconsIcon icon={Cancel01Icon} />
                </TooltipButton>
              )}
            </div>
            <span className="text-xs text-muted">{label}</span>
          </div>
        );
      })}
    </div>
  );
}
