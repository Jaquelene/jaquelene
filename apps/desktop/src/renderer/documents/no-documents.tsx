import { Button } from "@jaquelene/ui/button";
import { documentsIcon } from "#renderer/documents/documents-icon.ts";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";
import { EmptyState } from "#renderer/empty-state.tsx";

export function NoDocuments() {
  const openNewDocument = useOpenNewDocument();

  return (
    <EmptyState
      icon={documentsIcon}
      title="No documents yet"
      hint="Write down characters, places, rules or anything else."
    >
      <Button onClick={openNewDocument}>New document</Button>
    </EmptyState>
  );
}
