import { Schema } from "effect";
import { createPreference } from "#renderer/preferences/preference.ts";

const visitLimit = 100;

export const visits = createPreference("app.visits", Schema.Array(Schema.String), []);

export function rememberVisit(id: string) {
  const visited = visits.get();
  if (visited[0] === id) return;
  visits.set([id, ...visited.filter((visitedId) => visitedId !== id)].slice(0, visitLimit));
}

export function byRecentVisit<Item extends { id: string }>(
  items: readonly Item[],
  visited: readonly string[],
) {
  const ranks = new Map(visited.map((id, rank) => [id, rank]));
  const rankOf = (item: Item) => ranks.get(item.id) ?? visited.length;
  return items.toSorted((a, b) => rankOf(a) - rankOf(b));
}
