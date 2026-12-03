import type { AnyRouteMatch } from "@tanstack/react-router";

export function findSection<Match extends Pick<AnyRouteMatch, "staticData">>(
  matches: readonly Match[],
) {
  return matches.findLast((match) => match.staticData.sidebar);
}
