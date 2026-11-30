import { toasts } from "@jaquelene/ui/toast";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { loadNote, type OpenNote } from "#renderer/notes/notes.ts";
import { createStore } from "#renderer/store.ts";

interface NoteDialogState {
  isOpen: boolean;
  trail: readonly OpenNote[];
  finalFocus: FinalFocus;
}

export const noteDialog = createStore<NoteDialogState>({
  isOpen: false,
  trail: [],
  finalFocus: () => true,
});

export async function openNoteDialog(noteId: string, finalFocus: FinalFocus = () => true) {
  const state = noteDialog.get();
  const trail = state.isOpen ? state.trail : [];
  const index = trail.findIndex((openNote) => openNote.get().id === noteId);
  if (index !== -1) {
    noteDialog.set({ ...state, trail: trail.slice(0, index + 1) });
    return;
  }

  try {
    const openNote = await loadNote(noteId);
    if (!openNote || noteDialog.get() !== state) return;
    noteDialog.set({
      isOpen: true,
      trail: [...trail, openNote],
      finalFocus: state.isOpen ? state.finalFocus : finalFocus,
    });
  } catch {
    toasts.add({ title: "Couldn’t open the note. Try again." });
  }
}

export function closeNoteDialog() {
  noteDialog.set({ ...noteDialog.get(), isOpen: false });
}
