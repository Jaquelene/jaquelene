import { createFileRoute } from "@tanstack/react-router";
import { SettingsSidebar } from "#renderer/settings/settings-sidebar.tsx";

export const Route = createFileRoute("/settings")({
  staticData: { sidebar: <SettingsSidebar /> },
});
