import { createFileRoute, redirect } from "@tanstack/react-router";
import { DocumentPage } from "#renderer/documents/document-page.tsx";
import { DocumentTitle } from "#renderer/documents/document-title.tsx";
import { librarySource, loadDocument } from "#renderer/documents/documents.ts";
import { rememberVisit } from "#renderer/visits.ts";

export const Route = createFileRoute("/library/documents/$documentId")({
  staticData: { title: <DocumentTitle /> },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { documentId }, abortController: { signal } }) => {
    const document = await loadDocument(librarySource, documentId, signal);
    if (!document) throw redirect({ to: "/library", replace: true });
    rememberVisit(documentId);
    return document;
  },
  component: Document,
});

function Document() {
  const loadedDocument = Route.useLoaderData();
  return <DocumentPage key={loadedDocument.get().id} loadedDocument={loadedDocument} />;
}
