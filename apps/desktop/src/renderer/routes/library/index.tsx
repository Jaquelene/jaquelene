import { createFileRoute, redirect } from "@tanstack/react-router";
import { findRememberedItem } from "#renderer/app-shell/section-pages.ts";
import { documentLink, documents } from "#renderer/documents/documents.ts";
import { NoDocuments } from "#renderer/documents/no-documents.tsx";

export const Route = createFileRoute("/library/")({
  staticData: { title: "Library" },
  gcTime: 0,
  loader: async () => {
    const summaries = await documents.load();
    const document =
      findRememberedItem("/library", summaries, ({ id }) => `/library/documents/${id}`) ??
      summaries[0];
    if (!document) return;
    throw redirect({ ...documentLink(document.id), replace: true });
  },
  component: NoDocuments,
});
