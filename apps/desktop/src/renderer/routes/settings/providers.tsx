import { createFileRoute } from "@tanstack/react-router";
import { openRouter } from "#renderer/providers/openrouter/openrouter.ts";
import { OpenRouterSettings } from "#renderer/providers/openrouter/settings.tsx";

export const Route = createFileRoute("/settings/providers")({
  staticData: { title: "Providers" },
  preload: false,
  loader: openRouter.load,
  component: OpenRouterSettings,
});
