import { toasts } from "@jaquelene/ui/toast";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { loadEntry, type OpenEntry } from "#renderer/entries/entries.ts";
import { createStore } from "#renderer/store.ts";

interface EntryDialogState {
  isOpen: boolean;
  trail: readonly OpenEntry[];
  finalFocus: FinalFocus;
}

export const entryDialog = createStore<EntryDialogState>({
  isOpen: false,
  trail: [],
  finalFocus: () => true,
});

export async function openEntryDialog(entryId: string, finalFocus: FinalFocus = () => true) {
  const state = entryDialog.get();
  const trail = state.isOpen ? state.trail : [];
  const index = trail.findIndex((openEntry) => openEntry.get().id === entryId);
  if (index !== -1) {
    entryDialog.set({ ...state, trail: trail.slice(0, index + 1) });
    return;
  }

  try {
    const openEntry = await loadEntry(entryId);
    if (!openEntry || entryDialog.get() !== state) return;
    entryDialog.set({
      isOpen: true,
      trail: [...trail, openEntry],
      finalFocus: state.isOpen ? state.finalFocus : finalFocus,
    });
  } catch {
    toasts.add({ title: "Couldn’t open the entry. Try again." });
  }
}

export function closeEntryDialog() {
  entryDialog.set({ ...entryDialog.get(), isOpen: false });
}
