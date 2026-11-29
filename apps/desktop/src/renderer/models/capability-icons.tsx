import AiBrain01Icon from "@hugeicons-pro/core-stroke-rounded/AiBrain01Icon";
import ViewIcon from "@hugeicons-pro/core-stroke-rounded/ViewIcon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Capability } from "#bridge/providers.ts";

const details: Record<Capability, { label: string; icon: IconSvgElement }> = {
  vision: { label: "Vision", icon: ViewIcon },
  reasoning: { label: "Reasoning", icon: AiBrain01Icon },
};

export function CapabilityIcons({ capabilities }: { capabilities: readonly Capability[] }) {
  return (
    <span className="ml-auto flex shrink-0 gap-2 px-2 text-muted">
      {Capability.literals.map((capability) => {
        if (!capabilities.includes(capability))
          return <span key={capability} className="size-3.5" />;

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
