import { createFileRoute } from "@tanstack/react-router";
import { ScenarioHome } from "#renderer/scenarios/scenario-home.tsx";

export const Route = createFileRoute("/_main/scenarios/$scenarioId/")({
  component: ScenarioHome,
});
