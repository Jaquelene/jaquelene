import { useNavigate } from "@tanstack/react-router";
import { closeDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { DocumentUsesWarning } from "#renderer/documents/document-uses-warning.tsx";
import { deleteDocuments } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";

export const deleteDocumentsPrompt = createDeletePrompt("document");

export function DeleteDocumentsDialog() {
  const navigate = useNavigate();
  const openId = useOpenDocumentId();

  async function deleteAndLeave(documentIds: string[]) {
    await deleteDocuments(documentIds);
    closeDocumentDialog();
    if (openId !== undefined && documentIds.includes(openId)) {
      await navigate({ to: "/documents", replace: true });
    }
  }

  return (
    <DeleteDialog
      deletePrompt={deleteDocumentsPrompt}
      onDelete={deleteAndLeave}
      renderWarning={(items) => <DocumentUsesWarning items={items} />}
    />
  );
}
