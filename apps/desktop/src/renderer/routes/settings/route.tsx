import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Page } from "#renderer/app-shell/page.tsx";
import { SettingsSidebar } from "#renderer/settings/settings-sidebar.tsx";

export const Route = createFileRoute("/settings")({
  staticData: { sidebar: <SettingsSidebar /> },
  component: Settings,
});

function Settings() {
  return (
    <Page>
      <Outlet />
    </Page>
  );
}
