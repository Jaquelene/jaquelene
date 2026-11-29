import type { Capability, Effort, Model } from "#bridge/providers.ts";

export const effortLabels: Record<Effort, string> = {
  none: "Off",
  minimal: "Minimal",
  low: "Low",
  medium: "Medium",
  high: "High",
  xhigh: "Extra high",
  max: "Max",
};

const capabilityLabels: Record<Capability, string> = {
  vision: "Vision",
  reasoning: "Reasoning",
};

const contextFormat = new Intl.NumberFormat("en", { notation: "compact" });
const priceFormat = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  trailingZeroDisplay: "stripIfInteger",
});

export function formatModelSummary({ maker, capabilities }: Model) {
  return [maker.name, ...capabilities.map((capability) => capabilityLabels[capability])].join(
    " · ",
  );
}

export function formatModelDetails(model: Model) {
  const context = `${contextFormat.format(model.contextLength)} context`;
  if (model.promptPrice === 0 && model.completionPrice === 0) return `${context} · Free`;

  const promptPrice = priceFormat.format(model.promptPrice);
  const completionPrice = priceFormat.format(model.completionPrice);
  return `${context} · ${promptPrice} in · ${completionPrice} out`;
}
