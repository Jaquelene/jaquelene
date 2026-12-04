import { createFileRoute } from "@tanstack/react-router";
import { ScenarioListPage } from "#renderer/scenarios/scenario-list-page.tsx";
import { scenarios } from "#renderer/scenarios/scenarios.ts";

export const Route = createFileRoute("/_main/scenarios/")({
  staticData: { title: "Scenarios" },
  loader: scenarios.load,
  component: ScenarioListPage,
});
