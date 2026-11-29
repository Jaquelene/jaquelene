import { createFileRoute } from "@tanstack/react-router";
import { LibrarySidebar } from "#renderer/library/library-sidebar.tsx";

export const Route = createFileRoute("/library")({
  staticData: { sidebar: <LibrarySidebar /> },
});
