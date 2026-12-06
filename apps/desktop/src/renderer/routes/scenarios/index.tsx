import { createFileRoute } from "@tanstack/react-router";
import { imageFiles } from "#renderer/images/images.ts";
import { ScenarioShelf } from "#renderer/shelf/scenario-shelf.tsx";

export const Route = createFileRoute("/scenarios/")({
  staticData: { title: "Scenarios" },
  loader: () => imageFiles.load(),
  component: ScenarioShelf,
});
