import { createFileRoute, redirect } from "@tanstack/react-router";
import { documents } from "#renderer/documents/documents.ts";
import { ScenarioPage } from "#renderer/scenarios/scenario-page.tsx";
import { ScenarioTitle } from "#renderer/scenarios/scenario-title.tsx";
import { loadScenario, scenarios } from "#renderer/scenarios/scenarios.ts";

export const Route = createFileRoute("/_main/scenarios/$scenarioId")({
  staticData: { title: <ScenarioTitle /> },
  gcTime: 0,
  loader: async ({ params: { scenarioId } }) => {
    const [scenario] = await Promise.all([
      loadScenario(scenarioId),
      scenarios.load(),
      documents.load(),
    ]);
    if (!scenario) throw redirect({ to: "/", replace: true });
    return scenario;
  },
  component: Scenario,
});

function Scenario() {
  const loadedScenario = Route.useLoaderData();
  return <ScenarioPage key={loadedScenario.id} loadedScenario={loadedScenario} />;
}
