import { Schema } from "effect";
import { createPreference } from "#renderer/preferences/preference.ts";

export const sectionPages = createPreference(
  "app.sectionPages",
  Schema.Record(Schema.String, Schema.String),
  {},
);

export function rememberSectionPage(sectionId: string, href: string) {
  const pages = sectionPages.get();
  if (pages[sectionId] !== href) sectionPages.set({ ...pages, [sectionId]: href });
}
