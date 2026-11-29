import { createFileRoute, Outlet } from "@tanstack/react-router";
import { LibrarySidebar } from "#renderer/library/library-sidebar.tsx";
import { DeleteNotesDialog } from "#renderer/notes/delete-notes-dialog.tsx";
import { notes } from "#renderer/notes/notes.ts";

export const Route = createFileRoute("/library")({
  staticData: { title: "Library", sidebar: <LibrarySidebar /> },
  loader: notes.load,
  component: Library,
});

function Library() {
  return (
    <>
      <Outlet />
      <DeleteNotesDialog />
    </>
  );
}
