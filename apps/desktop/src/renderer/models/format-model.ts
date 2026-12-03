import type { Effort, Model, Pricing } from "#bridge/providers.ts";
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

function formatPricing(pricing: Pricing) {
  if (pricing._tag === "Subscription") return "Included in your subscription";
  if (pricing._tag === "PayPerUse") return "Charged per use";
  const { inputPerMillion, outputPerMillion } = pricing;
  if (inputPerMillion === 0 && outputPerMillion === 0) return "Free";
  return `${priceFormat.format(inputPerMillion)} in · ${priceFormat.format(outputPerMillion)} out`;
}

export function formatModelDetails({ contextLength, pricing }: Model) {
  const context = contextLength === null ? [] : [`${formatTokens(contextLength)} context`];
  return [...context, formatPricing(pricing)].join(" · ");
}
