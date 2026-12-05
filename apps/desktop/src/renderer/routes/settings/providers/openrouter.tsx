import { createFileRoute } from "@tanstack/react-router";
import { openRouter } from "#renderer/providers/openrouter/openrouter.ts";
import { OpenRouterSettings } from "#renderer/providers/openrouter/settings.tsx";
import { providerPage } from "#renderer/providers/provider-settings.tsx";

export const Route = createFileRoute("/settings/providers/openrouter")(
  providerPage("openrouter", <OpenRouterSettings />, openRouter.load),
);
