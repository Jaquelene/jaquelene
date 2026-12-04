import { createFileRoute, redirect } from "@tanstack/react-router";
import { findRememberedItem } from "#renderer/app-shell/section-pages.ts";
import { documentLink, documents } from "#renderer/documents/documents.ts";
import { NoDocuments } from "#renderer/documents/no-documents.tsx";

export const Route = createFileRoute("/documents/")({
  staticData: { title: "Documents" },
  beforeLoad: async ({ buildLocation }) => {
    const links = (await documents.load()).map(({ id }) => documentLink(id));
    const link =
      findRememberedItem("/documents", links, (option) => buildLocation(option).href) ?? links[0];
    if (link) throw redirect({ ...link, replace: true });
  },
  component: NoDocuments,
});
