import { createFileRoute } from "@tanstack/react-router";
import { HarnessSettings } from "#renderer/providers/harness-settings.tsx";
import { providerPage } from "#renderer/providers/provider-settings.tsx";

export const Route = createFileRoute("/settings/providers/claude")(
  providerPage("claude", <HarnessSettings id="claude" />),
);
