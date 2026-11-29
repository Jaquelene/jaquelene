import { createFileRoute } from "@tanstack/react-router";
import { NoteList } from "#renderer/notes/note-list.tsx";
import { notes } from "#renderer/notes/notes.ts";

export const Route = createFileRoute("/library/notes/")({
  staticData: { title: "Notes" },
  preload: false,
  gcTime: 0,
  loader: notes.refresh,
  component: NoteList,
});
