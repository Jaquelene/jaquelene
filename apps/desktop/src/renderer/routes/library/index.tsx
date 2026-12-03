import { createFileRoute, redirect } from "@tanstack/react-router";
import { sectionPages } from "#renderer/app-shell/section-pages.ts";
import { loadDocumentSummaries } from "#renderer/documents/documents.ts";
import { NoDocuments } from "#renderer/documents/no-documents.tsx";

export const Route = createFileRoute("/library/")({
  staticData: { title: "Library" },
  preload: false,
  gcTime: 0,
  loader: async ({ abortController: { signal } }) => {
    const summaries = await loadDocumentSummaries(signal);
    const remembered = sectionPages.get()["/library"];
    const document =
      summaries.find(({ id }) => remembered === `/library/documents/${id}`) ?? summaries[0];
    if (!document) return;
    throw redirect({
      to: "/library/documents/$documentId",
      params: { documentId: document.id },
      replace: true,
    });
  },
  component: NoDocuments,
});
