import { createFileRoute } from "@tanstack/react-router";
import { assets } from "#renderer/assets/assets.ts";
import { ScenarioShelf } from "#renderer/shelf/scenario-shelf.tsx";

export const Route = createFileRoute("/scenarios/")({
  staticData: { title: "Scenarios" },
  loader: () => assets.load(),
  component: ScenarioShelf,
});
