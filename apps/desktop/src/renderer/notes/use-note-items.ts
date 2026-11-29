import { useParams } from "@tanstack/react-router";
import { getNoteName, notes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const { compare } = new Intl.Collator(undefined, { numeric: true });

export function useNoteItems() {
  const list = useStore(notes) ?? [];
  return {
    items: list
      .map((note) => ({ id: note.id, name: getNoteName(note) }))
      .sort((a, b) => compare(a.name, b.name)),
    openId: useParams({ strict: false, select: ({ noteId }) => noteId }),
  };
}
