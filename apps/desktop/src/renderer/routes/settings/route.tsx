import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { SettingsSidebar } from "#renderer/settings/settings-sidebar.tsx";

export const Route = createFileRoute("/settings")({
  staticData: { sidebar: <SettingsSidebar /> },
  component: Settings,
});

function Settings() {
  return (
    <ScrollArea
      className="h-full"
      contentClassName="mx-auto max-w-2xl px-6 py-8"
      data-scroll-restoration-id={pageScrollId}
    >
      <Outlet />
    </ScrollArea>
  );
}
