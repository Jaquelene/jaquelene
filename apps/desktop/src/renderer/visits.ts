import { Schema } from "effect";
import { createPreference } from "#renderer/preferences/preference.ts";
import { type ReadableStore, useStore } from "#renderer/store.ts";

const visitLimit = 100;

const visits = createPreference("app.visits", Schema.Array(Schema.String), []);

export function rememberVisit(id: string) {
  const visited = visits.get();
  if (visited[0] === id) return;
  visits.set([id, ...visited.filter((visitedId) => visitedId !== id)].slice(0, visitLimit));
}

export function forgetVisits(ids: readonly string[]) {
  const visited = visits.get();
  const kept = visited.filter((id) => !ids.includes(id));
  if (kept.length < visited.length) visits.set(kept);
}

function sortByVisit<Item extends { id: string }>(
  items: readonly Item[],
  visited: readonly string[],
) {
  const ranks = new Map(visited.map((id, rank) => [id, rank]));
  const rankOf = (item: Item) => ranks.get(item.id) ?? visited.length;
  return items.toSorted((a, b) => rankOf(a) - rankOf(b));
}

export function findLastVisited<Item extends { id: string }>(items: readonly Item[]) {
  return sortByVisit(items, visits.get())[0];
}

export function useSortedByVisit<Item extends { id: string }>(
  store: ReadableStore<readonly Item[] | undefined>,
) {
  return sortByVisit(useStore(store) ?? [], useStore(visits));
}
