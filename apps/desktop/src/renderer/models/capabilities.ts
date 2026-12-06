import AiBrain03Icon from "@hugeicons-pro/core-stroke-rounded/AiBrain03Icon";
import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import ViewIcon from "@hugeicons-pro/core-stroke-rounded/ViewIcon";
import Wrench01Icon from "@hugeicons-pro/core-stroke-rounded/Wrench01Icon";
import type { IconSvgElement } from "@hugeicons/react";
import { Capability } from "#bridge/providers.ts";

interface CapabilityLook {
  label: string;
  icon: IconSvgElement;
}

export const capabilityLooks: Record<Capability, CapabilityLook> = {
  vision: { label: "Vision", icon: ViewIcon },
  reasoning: { label: "Reasoning", icon: AiBrain03Icon },
  tools: { label: "Tools", icon: Wrench01Icon },
  imageGeneration: { label: "Image generation", icon: AiImageIcon },
};

export function capabilitiesOf({ capabilities }: { capabilities: readonly Capability[] }) {
  return Capability.literals.filter((capability) => capabilities.includes(capability));
}
