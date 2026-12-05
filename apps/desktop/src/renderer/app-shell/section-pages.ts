import type { AnyRouter, RegisteredRouter, RouteIds } from "@tanstack/react-router";
import { Schema } from "effect";
import { matchHref } from "#renderer/app-shell/match-href.ts";
import { createPreference } from "#renderer/preferences/preference.ts";

export const sectionPages = createPreference(
  "app.sectionPages",
  Schema.Record(Schema.String, Schema.String),
  {},
);

export type SectionId = RouteIds<RegisteredRouter["routeTree"]>;

const mainSectionId: SectionId = "/_main";

export function getReturnHref() {
  return sectionPages.get()[mainSectionId] ?? "/";
}

export function findRememberedItem<Item>(
  sectionId: SectionId,
  items: readonly Item[],
  getHref: (item: Item) => string,
) {
  const remembered = sectionPages.get()[sectionId];
  return items.find((item) => getHref(item) === remembered);
}

export function rememberSectionPage(sectionId: SectionId, href: string) {
  const pages = sectionPages.get();
  if (pages[sectionId] !== href) sectionPages.set({ ...pages, [sectionId]: href });
}

export function forgetSectionPages(isGone: (href: string) => boolean) {
  const pages = sectionPages.get();
  const kept = Object.entries(pages).filter(([, href]) => !isGone(href));
  if (kept.length < Object.keys(pages).length) sectionPages.set(Object.fromEntries(kept));
}

export function forgetItemPages(router: AnyRouter, param: string, ids: readonly string[]) {
  forgetSectionPages((href) => {
    const [, params] = matchHref(router, href);
    return ids.some((id) => id === params[param]);
  });
}
