import { createFileRoute } from "@tanstack/react-router";
import { assets } from "#renderer/assets/assets.ts";
import { ScenariosPage } from "#renderer/shelf/scenarios-page.tsx";

export const Route = createFileRoute("/scenarios/")({
  staticData: { title: "Scenarios" },
  loader: () => assets.load(),
  component: ScenariosPage,
});
