import AiBrain03Icon from "@hugeicons-pro/core-stroke-rounded/AiBrain03Icon";
import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import RoboticIcon from "@hugeicons-pro/core-stroke-rounded/RoboticIcon";
import ViewIcon from "@hugeicons-pro/core-stroke-rounded/ViewIcon";
import Wrench01Icon from "@hugeicons-pro/core-stroke-rounded/Wrench01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { Capability } from "#bridge/providers.ts";

const details: Record<Capability, { label: string; icon: IconSvgElement }> = {
  vision: { label: "Vision", icon: ViewIcon },
  reasoning: { label: "Reasoning", icon: AiBrain03Icon },
  tools: { label: "Tools", icon: Wrench01Icon },
  imageGeneration: { label: "Image generation", icon: AiImageIcon },
  agent: {
    label: "Runs its own agent, adding instructions and tokens to every reply",
    icon: RoboticIcon,
  },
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
