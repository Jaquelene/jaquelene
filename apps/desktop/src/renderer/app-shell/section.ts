import type { AnyRouteMatch } from "@tanstack/react-router";

type SidebarMatch = Pick<AnyRouteMatch, "staticData">;

export function findSection<Match extends SidebarMatch>(matches: readonly Match[]) {
  return matches.find((match) => match.staticData.sidebar);
}

export function findSidebar<Match extends SidebarMatch>(matches: readonly Match[]) {
  return matches.findLast((match) => match.staticData.sidebar);
}
