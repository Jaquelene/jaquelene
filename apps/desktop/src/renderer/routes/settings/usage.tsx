import { createFileRoute } from "@tanstack/react-router";
import { providers } from "#renderer/providers/providers.ts";
import { UsageSettings } from "#renderer/usage/settings.tsx";
import { usageByRange, usageRange } from "#renderer/usage/usage.ts";

export const Route = createFileRoute("/settings/usage")({
  staticData: { title: "Usage" },
  preload: false,
  loader: async () => {
    await Promise.all([usageByRange[usageRange.get()].load(), providers.load()]);
  },
  component: UsageSettings,
});
