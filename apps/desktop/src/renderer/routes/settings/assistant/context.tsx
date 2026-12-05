import { createFileRoute } from "@tanstack/react-router";
import { ContextSettings } from "#renderer/compaction/context-settings.tsx";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/settings/assistant/context")({
  staticData: { title: "Assistant context" },
  loader: providers.load,
  component: () => <ContextSettings kind="assistant" />,
});
