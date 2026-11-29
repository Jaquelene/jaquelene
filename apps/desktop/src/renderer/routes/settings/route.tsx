import { createFileRoute, Outlet } from "@tanstack/react-router";
import { SettingsSidebar } from "#renderer/settings/settings-sidebar.tsx";

export const Route = createFileRoute("/settings")({
  staticData: { sidebar: <SettingsSidebar /> },
  component: Settings,
});

function Settings() {
  return (
    <div className="mx-auto max-w-2xl p-6">
      <Outlet />
    </div>
  );
}
