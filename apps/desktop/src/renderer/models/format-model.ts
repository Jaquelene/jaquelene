import type { Effort, Model } from "#bridge/providers.ts";

export const effortLabels: Record<Effort, string> = {
  none: "Off",
  minimal: "Minimal",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max",
};

const contextFormat = new Intl.NumberFormat("en", { notation: "compact" });
const priceFormat = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  maximumSignificantDigits: 3,
});

export function formatModelDetails({ contextLength, promptPrice, completionPrice }: Model) {
  const prices =
    promptPrice === 0 && completionPrice === 0
      ? "Free"
      : `${priceFormat.format(promptPrice)} / ${priceFormat.format(completionPrice)}`;
  return `${contextFormat.format(contextLength)} · ${prices}`;
}
