import { getRouteApi } from "@tanstack/react-router";

const scenarioRoute = getRouteApi("/scenarios/$scenarioId");

export function useOpenScenario() {
  return scenarioRoute.useLoaderData();
}
