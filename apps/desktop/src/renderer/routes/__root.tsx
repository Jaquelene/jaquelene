import { createRootRoute } from "@tanstack/react-router";
import { AppShell } from "#renderer/app-shell/app-shell.tsx";

export const Route = createRootRoute({
  component: AppShell,
});
