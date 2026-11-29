import { createHashHistory, createRouter } from "@tanstack/react-router";
import { Schema } from "effect";
import type { ReactNode } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { routeTree } from "#renderer/routeTree.gen.ts";

const lastPage = createPreference("app.lastPage", Schema.String, "/");

const history = createHashHistory();
if (!window.location.hash) history.replace(lastPage.get());

export const router = createRouter({
  routeTree,
  history,
  defaultPreload: "intent",
  scrollRestoration: true,
  scrollToTopSelectors: [`[data-scroll-restoration-id="${pageScrollId}"]`],
});

router.subscribe("onResolved", ({ toLocation }) => lastPage.set(toLocation.href));

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
  interface StaticDataRouteOption {
    title?: string;
    sidebar?: ReactNode;
  }
}
