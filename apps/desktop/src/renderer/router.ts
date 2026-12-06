import { createHashHistory, createRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PageError } from "#renderer/app-shell/page-error.tsx";
import { PageLoading } from "#renderer/app-shell/page-loading.tsx";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { rememberSectionPage } from "#renderer/app-shell/section-pages.ts";
import { findSection } from "#renderer/app-shell/section.ts";
import { loadHoldMs } from "#renderer/backend/live-value.ts";
import { routeTree } from "#renderer/routeTree.gen.ts";
import { pageHref } from "#renderer/viewer/viewer-history.ts";

export const router = createRouter({
  routeTree,
  history: createHashHistory(),
  defaultErrorComponent: PageError,
  defaultPendingComponent: PageLoading,
  defaultPreload: "intent",
  defaultPreloadStaleTime: loadHoldMs,
  defaultPreloadGcTime: loadHoldMs,
  scrollRestoration: true,
  scrollToTopSelectors: [`[data-scroll-restoration-id="${pageScrollId}"]`],
});

router.subscribe("onResolved", ({ toLocation }) => {
  const section = findSection(router.state.matches);
  if (section) rememberSectionPage(section.routeId, pageHref(toLocation.href));
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
  interface StaticDataRouteOption {
    title?: ReactNode;
    sidebar?: ReactNode;
  }
}
