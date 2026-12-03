import type { AnyRouter } from "@tanstack/react-router";

export function matchHref(router: AnyRouter, href: string) {
  return router.getMatchedRoutes(new URL(href, location.href).pathname);
}
