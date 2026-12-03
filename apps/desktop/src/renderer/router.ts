import { createHashHistory, createRouter } from "@tanstack/react-router";
import { Schema } from "effect";
import type { ReactNode } from "react";
import { PageError } from "#renderer/app-shell/page-error.tsx";
import { PageLoading } from "#renderer/app-shell/page-loading.tsx";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { rememberSectionPage } from "#renderer/app-shell/section-pages.ts";
import { findSection } from "#renderer/app-shell/section.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { routeTree } from "#renderer/routeTree.gen.ts";

const lastPage = createPreference("app.lastPage", Schema.String, "/");

const history = createHashHistory();
if (!window.location.hash) history.replace(lastPage.get());

export const router = createRouter({
  routeTree,
  history,
  defaultErrorComponent: PageError,
  defaultPendingComponent: PageLoading,
  defaultPreload: "intent",
  scrollRestoration: true,
  scrollToTopSelectors: [`[data-scroll-restoration-id="${pageScrollId}"]`],
});

router.subscribe("onResolved", ({ toLocation }) => {
  lastPage.set(toLocation.href);
  const section = findSection(router.state.matches);
  if (section) rememberSectionPage(section.routeId, toLocation.href);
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
