import { createFileRoute } from "@tanstack/react-router";
import { ContextSettings, loadContextSettings } from "#renderer/compaction/context-settings.tsx";

export const Route = createFileRoute("/settings/assistant/context")({
  staticData: { title: "Assistant context" },
  loader: loadContextSettings,
  component: () => <ContextSettings kind="assistant" />,
});
