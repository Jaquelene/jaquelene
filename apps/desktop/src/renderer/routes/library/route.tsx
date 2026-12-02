import { createFileRoute } from "@tanstack/react-router";
import { LibrarySidebar } from "#renderer/library/library-sidebar.tsx";
import { entries } from "#renderer/entries/entries.ts";

export const Route = createFileRoute("/library")({
  staticData: { sidebar: <LibrarySidebar /> },
  loader: entries.load,
});
