import { createFileRoute } from "@tanstack/react-router";
import { DiskLoading } from "#renderer/disk/loading.tsx";
import { DiskSettings } from "#renderer/disk/settings.tsx";

export const Route = createFileRoute("/settings/disk")({
  staticData: { title: "Disk" },
  codeSplitGroupings: [["component"]],
  pendingComponent: DiskLoading,
  pendingMs: 0,
  pendingMinMs: 0,
  component: DiskSettings,
});
