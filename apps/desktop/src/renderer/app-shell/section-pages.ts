import type { RegisteredRouter, RouteIds } from "@tanstack/react-router";
import { Schema } from "effect";
import { createPreference } from "#renderer/preferences/preference.ts";

export const sectionPages = createPreference(
  "app.sectionPages",
  Schema.Record(Schema.String, Schema.String),
  {},
);

export type SectionId = RouteIds<RegisteredRouter["routeTree"]>;

const mainSectionId: SectionId = "/_main";

export function getReturnHref(pages: Record<string, string>) {
  return pages[mainSectionId] ?? "/";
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
