import { createRootRoute, Navigate } from "@tanstack/react-router";
import { AppShell } from "#renderer/app-shell/app-shell.tsx";
import { MainSidebar } from "#renderer/app-shell/main-sidebar.tsx";

export const Route = createRootRoute({
  staticData: { sidebar: <MainSidebar /> },
  component: AppShell,
  notFoundComponent: () => <Navigate to="/" replace />,
});
