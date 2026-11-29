import IdeaIcon from "@hugeicons-pro/core-stroke-rounded/IdeaIcon";
import ViewIcon from "@hugeicons-pro/core-stroke-rounded/ViewIcon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Tooltip } from "@jaquelene/ui/tooltip";
import type { Capability } from "#bridge/providers.ts";

const details: Record<Capability, { label: string; icon: IconSvgElement }> = {
  vision: { label: "Vision", icon: ViewIcon },
  reasoning: { label: "Reasoning", icon: IdeaIcon },
};

export function CapabilityIcons({ capabilities }: { capabilities: readonly Capability[] }) {
  return (
    <span className="flex min-w-8.5 shrink-0 justify-end gap-1.5">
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
