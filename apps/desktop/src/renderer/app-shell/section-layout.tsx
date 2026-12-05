import { Shell } from "@jaquelene/ui/shell";
import { Outlet, useMatches } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { findSidebar } from "#renderer/app-shell/section.ts";

export function SectionLayout({ children = <Outlet /> }: { children?: ReactNode }) {
  const match = useMatches({ select: findSidebar });

  return (
    <>
      <Shell.SidebarContent data-scroll-restoration-id={match?.routeId}>
        {match?.staticData.sidebar}
      </Shell.SidebarContent>
      {children}
    </>
  );
}
