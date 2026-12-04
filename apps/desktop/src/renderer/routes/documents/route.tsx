import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { DocumentsSidebar } from "#renderer/documents/documents-sidebar.tsx";
import { documents } from "#renderer/documents/documents.ts";

export const Route = createFileRoute("/documents")({
  staticData: { sidebar: <DocumentsSidebar /> },
  loader: documents.load,
  component: SectionLayout,
});
