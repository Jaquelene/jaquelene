import type { Effort, Model } from "#bridge/providers.ts";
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

export function describeContext({ contextLength }: Model) {
  return contextLength === null ? undefined : `${formatTokens(contextLength)} context`;
}

export function describeCost({ pricing }: Model) {
  if (pricing._tag === "Subscription") return "No extra cost with your subscription";
  if (pricing._tag === "PayPerUse") return "Charged per use";
  const { inputPerMillion, outputPerMillion } = pricing;
  if (inputPerMillion === 0 && outputPerMillion === 0) return "Free";
  return `${priceFormat.format(inputPerMillion)} in · ${priceFormat.format(outputPerMillion)} out per million tokens`;
}
