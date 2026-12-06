import { createRootRoute, Navigate } from "@tanstack/react-router";
import { AppShell } from "#renderer/app-shell/app-shell.tsx";
import { validateViewerSearch } from "#renderer/viewer/viewer-history.ts";

export const Route = createRootRoute({
  validateSearch: validateViewerSearch,
  component: AppShell,
  notFoundComponent: () => <Navigate to="/" replace />,
});
