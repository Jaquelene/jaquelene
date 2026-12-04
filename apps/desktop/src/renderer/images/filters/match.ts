import type { Asset } from "#bridge/assets.ts";
import { type UsageByAsset, usageOf } from "#renderer/assets/assets.ts";
import { facetOf, type ImageFacts } from "#renderer/images/filters/facets.ts";
import type { Filter, Rule } from "#renderer/images/filters/filter.ts";

function matchesRule({ facet, values, negated }: Rule, facts: ImageFacts) {
  const { matches } = facetOf(facet);
  return values.some((value) => matches(value, facts)) !== negated;
}

function clausesOf(filter: Filter) {
  const clauses: Rule[][] = [];
  for (const rule of filter) {
    const clause = clauses.at(-1);
    if (clause && rule.join === "and") clause.push(rule);
    else clauses.push([rule]);
  }
  return clauses;
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

export function filterImages(images: readonly Asset[], usage: UsageByAsset, filter: Filter) {
  if (filter.length === 0) return images;
  const clauses = clausesOf(filter);
  const today = startOfToday();
  return images.filter((image) => {
    const facts = { image, usage: usageOf(usage, image.id), today };
    return clauses.some((clause) => clause.every((rule) => matchesRule(rule, facts)));
  });
}
