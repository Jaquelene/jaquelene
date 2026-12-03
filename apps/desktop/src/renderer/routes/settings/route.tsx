import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ItemPage } from "#renderer/app-shell/item-page.tsx";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { SettingsSidebar } from "#renderer/settings/settings-sidebar.tsx";

export const Route = createFileRoute("/settings")({
  staticData: { sidebar: <SettingsSidebar /> },
  component: Settings,
});

function Settings() {
  return (
    <SectionLayout>
      <ItemPage>
        <Outlet />
      </ItemPage>
    </SectionLayout>
  );
}
