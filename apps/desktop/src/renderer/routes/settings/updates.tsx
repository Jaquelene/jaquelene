import { createFileRoute } from "@tanstack/react-router";
import { UpdaterSettings } from "#renderer/updater/settings.tsx";
import { updater } from "#renderer/updater/updater.ts";

export const Route = createFileRoute("/settings/updates")({
  staticData: { title: "Updates" },
  loader: updater.load,
  component: UpdaterSettings,
});
