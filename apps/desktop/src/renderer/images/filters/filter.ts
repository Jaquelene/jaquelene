import type { FacetKey } from "#renderer/images/filters/facets.ts";

export type Join = "and" | "or";

export interface Rule {
  facet: FacetKey;
  values: readonly string[];
  negated: boolean;
  join: Join;
}

export type Filter = readonly Rule[];

export interface FilterEditor {
  filter: Filter;
  onChange: (filter: Filter) => void;
}

export function newRule(facet: FacetKey, value: string): Rule {
  return { facet, values: [value], negated: false, join: "and" };
}

export function otherJoin(join: Join): Join {
  return join === "and" ? "or" : "and";
}

export function toggleValue(values: readonly string[], value: string) {
  return values.includes(value) ? values.filter((held) => held !== value) : [...values, value];
}

export function replaceAt(filter: Filter, index: number, next: Rule | null): Filter {
  return next === null || next.values.length === 0
    ? filter.toSpliced(index, 1)
    : filter.with(index, next);
}
