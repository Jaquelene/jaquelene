import { createFileRoute, redirect } from "@tanstack/react-router";
import { NoDocuments } from "#renderer/documents/no-documents.tsx";
import { loadDocumentSummaries } from "#renderer/documents/documents.ts";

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
