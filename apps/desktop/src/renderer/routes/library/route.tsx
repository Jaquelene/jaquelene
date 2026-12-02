import { createFileRoute } from "@tanstack/react-router";
import { LibrarySidebar } from "#renderer/library/library-sidebar.tsx";
import { documents } from "#renderer/documents/documents.ts";

export const Route = createFileRoute("/library")({
  staticData: { sidebar: <LibrarySidebar /> },
  loader: documents.load,
});
