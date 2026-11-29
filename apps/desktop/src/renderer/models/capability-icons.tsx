import Brain01Icon from "@hugeicons-pro/core-stroke-rounded/Brain01Icon";
import ViewIcon from "@hugeicons-pro/core-stroke-rounded/ViewIcon";
import Wrench01Icon from "@hugeicons-pro/core-stroke-rounded/Wrench01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { Capability } from "#bridge/providers.ts";

const details: Record<Capability, { label: string; icon: IconSvgElement }> = {
  vision: { label: "Vision", icon: ViewIcon },
  reasoning: { label: "Reasoning", icon: Brain01Icon },
  tools: { label: "Tools", icon: Wrench01Icon },
};

export function CapabilityIcons({ capabilities }: { capabilities: readonly Capability[] }) {
  return (
    <span className="ml-auto flex shrink-0 gap-1.5 pl-2 text-muted">
      {capabilities.map((capability) => {
        const { label, icon } = details[capability];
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
