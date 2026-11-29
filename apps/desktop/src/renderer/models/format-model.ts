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

export function formatModelDetails(model: Model) {
  const context = `${formatTokens(model.contextLength)} context`;
  if (model.promptPrice === 0 && model.completionPrice === 0) return `${context} · Free`;

  const promptPrice = priceFormat.format(model.promptPrice);
  const completionPrice = priceFormat.format(model.completionPrice);
  return `${context} · ${promptPrice} in · ${completionPrice} out`;
}
