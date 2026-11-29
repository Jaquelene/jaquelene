import { createFileRoute } from "@tanstack/react-router";
import { diskTraces } from "#renderer/disk/disk-traces.ts";
import { DiskSettings } from "#renderer/disk/settings.tsx";

export const Route = createFileRoute("/settings/disk")({
  staticData: { title: "Disk" },
  loader: diskTraces.load,
  component: DiskSettings,
});
