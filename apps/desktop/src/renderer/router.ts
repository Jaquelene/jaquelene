import { createHashHistory, createRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { routeTree } from "#renderer/routeTree.gen.ts";

export const router = createRouter({
  routeTree,
  history: createHashHistory(),
  defaultPreload: "intent",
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
