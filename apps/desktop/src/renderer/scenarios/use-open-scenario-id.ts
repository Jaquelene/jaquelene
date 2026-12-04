import { useParams } from "@tanstack/react-router";

export function useOpenScenarioId() {
  return useParams({ strict: false, select: ({ scenarioId }) => scenarioId });
}
