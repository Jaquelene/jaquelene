import { createFileRoute } from "@tanstack/react-router";
import { UsageSettings } from "#renderer/usage/settings.tsx";

export const Route = createFileRoute("/settings/usage")({
  staticData: { title: "Usage" },
  component: UsageSettings,
});
