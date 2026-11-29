import { createFileRoute } from "@tanstack/react-router";
import { OpenRouterSettings } from "#renderer/providers/openrouter-settings.tsx";

export const Route = createFileRoute("/settings/providers")({
  staticData: { title: "Providers" },
  component: OpenRouterSettings,
});
