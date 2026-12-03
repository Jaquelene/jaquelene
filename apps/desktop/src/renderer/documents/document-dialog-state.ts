import { toasts } from "@jaquelene/ui/toast";
import type { DocumentSource } from "#renderer/documents/document-source.ts";
import { loadDocument, type OpenDocument } from "#renderer/documents/documents.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { createStore } from "#renderer/store.ts";

interface DocumentDialogState {
  isOpen: boolean;
  trail: readonly OpenDocument[];
  finalFocus: FinalFocus;
}

export const documentDialog = createStore<DocumentDialogState>({
  isOpen: false,
  trail: [],
  finalFocus: () => true,
});

export async function openDocumentDialog(
  source: DocumentSource,
  documentId: string,
  finalFocus: FinalFocus = () => true,
) {
  const state = documentDialog.get();
  const trail = state.isOpen ? state.trail : [];
  const index = trail.findIndex(
    (openDocument) =>
      openDocument.source.key === source.key && openDocument.get().id === documentId,
  );
  if (index !== -1) {
    documentDialog.set({ ...state, trail: trail.slice(0, index + 1) });
    return;
  }

  try {
    const openDocument = await loadDocument(source, documentId);
    if (!openDocument || documentDialog.get() !== state) return;
    documentDialog.set({
      isOpen: true,
      trail: [...trail, openDocument],
      finalFocus: state.isOpen ? state.finalFocus : finalFocus,
    });
  } catch {
    toasts.add({ title: "Couldn’t open the document. Try again." });
  }
}

export function closeDocumentDialog() {
  documentDialog.set({ ...documentDialog.get(), isOpen: false });
}
