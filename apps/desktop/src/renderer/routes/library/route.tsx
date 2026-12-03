import { createFileRoute } from "@tanstack/react-router";
import { documents } from "#renderer/documents/documents.ts";
import { LibrarySidebar } from "#renderer/library/library-sidebar.tsx";

export const Route = createFileRoute("/library")({
  staticData: { sidebar: <LibrarySidebar /> },
  loader: documents.load,
});
