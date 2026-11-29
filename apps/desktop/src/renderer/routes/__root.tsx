import { createRootRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "#renderer/app-shell/app-shell.tsx";

export const Route = createRootRoute({
  component: Root,
});

function Root() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
