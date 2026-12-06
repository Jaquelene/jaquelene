import { matchSorter, rankings } from "match-sorter";

const resultLimit = 50;

interface Searchable {
  label: string;
  keywords?: readonly string[];
}

const keys = ["label", "keywords"];
const keepOrder = () => 0;

export function rank<Item extends Searchable>(items: readonly Item[], query: string) {
  return matchSorter(items, query, { keys, threshold: rankings.NO_MATCH, baseSort: keepOrder });
}

export function search<Item extends Searchable>(
  items: readonly Item[],
  query: string,
  limit = resultLimit,
) {
  return matchSorter(items, query, {
    keys,
    threshold: rankings.CONTAINS,
    baseSort: keepOrder,
  }).slice(0, limit);
}
