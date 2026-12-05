import { createFileRoute, redirect } from "@tanstack/react-router";
import { ScenarioPartPage } from "#renderer/scenarios/scenario-part-page.tsx";
import { scenarioParts } from "#renderer/scenarios/scenarios.ts";

export const Route = createFileRoute("/_main/scenarios/$scenarioId/$part")({
  beforeLoad: ({ params: { scenarioId, part } }) => {
    const found = scenarioParts.find(({ slug }) => slug === part);
    if (!found) throw redirect({ to: "/scenarios/$scenarioId", params: { scenarioId } });
    return { part: found };
  },
  component: Part,
});

function Part() {
  const { part } = Route.useRouteContext();
  return <ScenarioPartPage key={part.slug} part={part} />;
}
