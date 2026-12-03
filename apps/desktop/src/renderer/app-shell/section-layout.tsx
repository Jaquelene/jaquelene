import { Shell } from "@jaquelene/ui/shell";
import { Outlet, useMatch } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function SectionLayout({ children = <Outlet /> }: { children?: ReactNode }) {
  const routeId = useMatch({ strict: false, select: (match) => match.routeId });
  const sidebar = useMatch({ strict: false, select: (match) => match.staticData.sidebar });

  return (
    <>
      <Shell.SidebarContent data-scroll-restoration-id={routeId}>{sidebar}</Shell.SidebarContent>
      {children}
    </>
  );
}
