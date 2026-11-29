import { createFileRoute } from "@tanstack/react-router";
import { UpdaterSettings } from "#renderer/updater/settings.tsx";

export const Route = createFileRoute("/settings/updates")({
  staticData: { title: "Updates" },
  component: UpdaterSettings,
});
