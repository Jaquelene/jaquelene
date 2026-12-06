import { matchSorter, rankings } from "match-sorter";

const resultLimit = 50;

interface Searchable {
  label: string;
  keywords?: readonly string[];
}

export function rank<Item extends Searchable>(items: readonly Item[], query: string) {
  return matchSorter(items, query, {
    keys: ["label", "keywords"],
    threshold: rankings.NO_MATCH,
    baseSort: () => 0,
  });
}

export function search<Item extends Searchable>(
  items: readonly Item[],
  query: string,
  limit = resultLimit,
) {
  return matchSorter(items, query, {
    keys: ["label", "keywords"],
    threshold: rankings.CONTAINS,
    baseSort: () => 0,
  }).slice(0, limit);
}
