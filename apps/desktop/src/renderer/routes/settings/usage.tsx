import { createFileRoute } from "@tanstack/react-router";
import { providers } from "#renderer/providers/providers.ts";
import { UsageSettings } from "#renderer/usage/settings.tsx";
import { getUsage, usageRange, usageSource } from "#renderer/usage/usage.ts";

export const Route = createFileRoute("/settings/usage")({
  staticData: { title: "Usage" },
  preload: false,
  loader: async () => {
    const usage = getUsage({ range: usageRange.get(), source: usageSource.get() });
    await Promise.all([usage.load(), providers.load()]);
  },
  component: UsageSettings,
});
