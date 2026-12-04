import AiBrain03Icon from "@hugeicons-pro/core-stroke-rounded/AiBrain03Icon";
import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import ViewIcon from "@hugeicons-pro/core-stroke-rounded/ViewIcon";
import Wrench01Icon from "@hugeicons-pro/core-stroke-rounded/Wrench01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { Capability } from "#bridge/providers.ts";

const shown: ReadonlyArray<{ capability: Capability; label: string; icon: IconSvgElement }> = [
  { capability: "imageGeneration", label: "Image generation", icon: AiImageIcon },
  { capability: "vision", label: "Vision", icon: ViewIcon },
  { capability: "reasoning", label: "Reasoning", icon: AiBrain03Icon },
  { capability: "tools", label: "Tools", icon: Wrench01Icon },
];

export function CapabilityIcons({ capabilities }: { capabilities: readonly Capability[] }) {
  return (
    <span className="ml-auto flex shrink-0 gap-2 px-2 text-muted">
      {shown.map(({ capability, label, icon }) => {
        if (!capabilities.includes(capability))
          return <span key={capability} className="size-3.5" />;

        return (
          <Tooltip.Root key={capability}>
            <Tooltip.Trigger render={<span role="img" aria-label={label} />}>
              <HugeiconsIcon icon={icon} className="size-3.5" />
            </Tooltip.Trigger>
            <Tooltip.Content>{label}</Tooltip.Content>
          </Tooltip.Root>
        );
      })}
    </span>
  );
}
