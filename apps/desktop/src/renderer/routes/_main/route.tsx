import { createFileRoute } from "@tanstack/react-router";
import { MainSidebar } from "#renderer/app-shell/main-sidebar.tsx";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";

export const Route = createFileRoute("/_main")({
  staticData: { sidebar: <MainSidebar /> },
  component: SectionLayout,
});
