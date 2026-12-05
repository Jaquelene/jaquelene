import { getRouteApi } from "@tanstack/react-router";

const scenarioRoute = getRouteApi("/_main/scenarios/$scenarioId");

export function useOpenScenario() {
  return scenarioRoute.useLoaderData();
}
