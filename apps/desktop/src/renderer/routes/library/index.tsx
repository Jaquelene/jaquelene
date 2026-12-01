import { createFileRoute, redirect } from "@tanstack/react-router";
import { NoNotes } from "#renderer/notes/no-notes.tsx";
import { loadNoteSummaries } from "#renderer/notes/notes.ts";

export const Route = createFileRoute("/library/")({
  staticData: { title: "Library" },
  preload: false,
  gcTime: 0,
  loader: async ({ abortController: { signal } }) => {
    const [note] = await loadNoteSummaries(signal);
    if (!note) return;
    throw redirect({
      to: "/library/notes/$noteId",
      params: { noteId: note.id },
      replace: true,
    });
  },
  component: NoNotes,
});
