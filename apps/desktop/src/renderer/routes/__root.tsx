import { createRootRoute, Navigate } from "@tanstack/react-router";
import { AppShell } from "#renderer/app-shell/app-shell.tsx";

export const Route = createRootRoute({
  component: AppShell,
  notFoundComponent: () => <Navigate to="/" replace />,
});
