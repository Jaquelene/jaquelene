import { createFileRoute } from "@tanstack/react-router";
import { ContextSettings, loadContextSettings } from "#renderer/compaction/context-settings.tsx";

export const Route = createFileRoute("/settings/campaigns/context")({
  staticData: { title: "Campaign context" },
  loader: () => loadContextSettings("campaign"),
  component: () => <ContextSettings kind="campaign" />,
});
