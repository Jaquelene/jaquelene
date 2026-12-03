import { createFileRoute } from "@tanstack/react-router";
import { SectionLayout } from "#renderer/app-shell/section-layout.tsx";
import { documents } from "#renderer/documents/documents.ts";
import { LibrarySidebar } from "#renderer/library/library-sidebar.tsx";

export const Route = createFileRoute("/library")({
  staticData: { sidebar: <LibrarySidebar /> },
  loader: documents.load,
  component: SectionLayout,
});
