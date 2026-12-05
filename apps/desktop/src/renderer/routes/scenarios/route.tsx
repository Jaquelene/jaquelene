import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { ScenariosSidebar } from "#renderer/scenarios/scenarios-sidebar.tsx";
import { scenarios } from "#renderer/scenarios/scenarios.ts";

export const Route = createFileRoute("/scenarios")({
  staticData: { sidebar: <ScenariosSidebar /> },
  loader: scenarios.load,
  component: SectionLayout,
});
