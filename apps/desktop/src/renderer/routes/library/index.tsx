import { createFileRoute, redirect } from "@tanstack/react-router";
import { loadDocumentSummaries } from "#renderer/documents/documents.ts";
import { NoDocuments } from "#renderer/documents/no-documents.tsx";

export const Route = createFileRoute("/library/")({
  staticData: { title: "Library" },
  preload: false,
  gcTime: 0,
  loader: async ({ abortController: { signal } }) => {
    const [document] = await loadDocumentSummaries(signal);
    if (!document) return;
    throw redirect({
      to: "/library/documents/$documentId",
      params: { documentId: document.id },
      replace: true,
    });
  },
  component: NoDocuments,
});
