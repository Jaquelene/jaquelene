import { createFileRoute } from "@tanstack/react-router";
import { LibrarySidebar } from "#renderer/library/library-sidebar.tsx";
import { notes } from "#renderer/notes/notes.ts";

export const Route = createFileRoute("/library")({
  staticData: { title: "Library", sidebar: <LibrarySidebar /> },
  loader: notes.load,
});
