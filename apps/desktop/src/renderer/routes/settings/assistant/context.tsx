import { createFileRoute } from "@tanstack/react-router";
import { ContextSettings, loadContextSettings } from "#renderer/compaction/context-settings.tsx";

export const Route = createFileRoute("/settings/assistant/context")({
  staticData: { title: "Assistant context" },
  preload: false,
  loader: () => loadContextSettings("assistant"),
  component: () => <ContextSettings kind="assistant" />,
});
