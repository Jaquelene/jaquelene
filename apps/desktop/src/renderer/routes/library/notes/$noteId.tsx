import { createFileRoute, redirect } from "@tanstack/react-router";
import { PlayButton } from "#renderer/campaigns/play-button.tsx";
import { NotePage } from "#renderer/notes/note-page.tsx";
import { NoteTitle } from "#renderer/notes/note-title.tsx";
import { loadNote } from "#renderer/notes/notes.ts";

export const Route = createFileRoute("/library/notes/$noteId")({
  staticData: {
    title: <NoteTitle renderAction={(note) => <PlayButton key={note.id} {...note} />} />,
  },
  preload: false,
  gcTime: 0,
  loader: async ({ params: { noteId }, abortController: { signal } }) => {
    const note = await loadNote(noteId, signal);
    if (!note) throw redirect({ to: "/library", replace: true });
    return note;
  },
  component: Note,
});

function Note() {
  const loadedNote = Route.useLoaderData();
  return <NotePage key={loadedNote.get().id} loadedNote={loadedNote} />;
}
