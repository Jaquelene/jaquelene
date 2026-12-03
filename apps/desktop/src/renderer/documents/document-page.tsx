import { useState } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { DocumentWorkspace } from "#renderer/documents/document-workspace.tsx";
import type { OpenDocument } from "#renderer/documents/documents.ts";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";

export function DocumentPage({ loadedDocument }: { loadedDocument: OpenDocument }) {
  const [openDocument] = useState(loadedDocument);
  const keepsFocus = useKeepsFocus();
  const isUnnamed = openDocument.get().name === "";

  return (
    <DocumentWorkspace
      openDocument={openDocument}
      autoFocus={isUnnamed && !keepsFocus ? "name" : undefined}
      scrollId={pageScrollId}
    />
  );
}
