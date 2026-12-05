import { Capability, type Effort, type Model } from "#bridge/providers.ts";
import { formatTokens } from "#renderer/format-tokens.ts";

export const effortLabels: Record<Effort, string> = {
  none: "Off",
  minimal: "Minimal",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max",
};

const priceFormat = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  trailingZeroDisplay: "stripIfInteger",
});

export const abilityLabels: Record<Capability, string> = {
  vision: "Sees images",
  reasoning: "Reasons",
  tools: "Uses tools",
  imageGeneration: "Makes images",
};

export function describeAbilities({ capabilities, contextLength }: Model) {
  const abilities = Capability.literals.filter((ability) => capabilities.includes(ability));
  const context = contextLength === null ? [] : [`${formatTokens(contextLength)} context`];
  return [...abilities.map((ability) => abilityLabels[ability]), ...context].join(" · ");
}

export function describeCost({ pricing }: Model) {
  if (pricing._tag === "Subscription") return "No extra cost with your subscription";
  if (pricing._tag === "PayPerUse") return "Charged per use";
  const { inputPerMillion, outputPerMillion } = pricing;
  if (inputPerMillion === 0 && outputPerMillion === 0) return "Free";
  return `${priceFormat.format(inputPerMillion)} in · ${priceFormat.format(outputPerMillion)} out per million tokens`;
}
