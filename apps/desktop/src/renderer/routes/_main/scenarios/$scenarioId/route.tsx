import { createFileRoute, redirect } from "@tanstack/react-router";
import { documents } from "#renderer/documents/documents.ts";
import { ScenarioLayout } from "#renderer/scenarios/scenario-layout.tsx";
import { ScenarioSidebar } from "#renderer/scenarios/scenario-sidebar.tsx";
import { ScenarioTitle } from "#renderer/scenarios/scenario-title.tsx";
import { openScenario, scenarios } from "#renderer/scenarios/scenarios.ts";

export const Route = createFileRoute("/_main/scenarios/$scenarioId")({
  staticData: { title: <ScenarioTitle />, sidebar: <ScenarioSidebar /> },
  staleTime: Infinity,
  gcTime: 0,
  loader: async ({ params: { scenarioId } }) => {
    const [open] = await Promise.all([
      openScenario(scenarioId),
      scenarios.load(),
      documents.load(),
    ]);
    if (!open) throw redirect({ to: "/", replace: true });
    return open;
  },
  component: Scenario,
});

function Scenario() {
  const open = Route.useLoaderData();
  return <ScenarioLayout key={open.get().id} openScenario={open} />;
}
