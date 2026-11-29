import { createHashHistory, createRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { routeTree } from "#renderer/routeTree.gen.ts";

export const router = createRouter({
  routeTree,
  history: createHashHistory(),
  defaultPreload: "intent",
  scrollRestoration: true,
  scrollToTopSelectors: [`[data-scroll-restoration-id="${pageScrollId}"]`],
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
  interface StaticDataRouteOption {
    title?: string;
    sidebar?: ReactNode;
  }
}
