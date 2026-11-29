import { createFileRoute } from "@tanstack/react-router";
import { DiskSettings } from "#renderer/disk/settings.tsx";

export const Route = createFileRoute("/settings/disk")({
  staticData: { title: "Disk" },
  component: DiskSettings,
});
