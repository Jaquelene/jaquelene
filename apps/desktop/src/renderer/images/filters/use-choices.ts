import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import type { Choice, Facet } from "#renderer/images/filters/facets.ts";
import { useStore } from "#renderer/store.ts";

export function useChoicesOf() {
  const campaignChoices: Choice[] = (useStore(campaigns) ?? []).map(({ id, title }) => ({
    value: id,
    label: title,
    icon: CompassIcon,
  }));
  return (facet: Facet) => (facet.lookup === "campaigns" ? campaignChoices : facet.choices);
}

export function labelOf(choices: readonly Choice[], value: string) {
  return choices.find((choice) => choice.value === value)?.label ?? "Unknown";
}
