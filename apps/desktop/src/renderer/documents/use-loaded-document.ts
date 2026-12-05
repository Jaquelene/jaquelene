import { useEffect, useState } from "react";
import { loadDocument, type OpenDocument } from "#renderer/documents/documents.ts";

export function useLoadedDocument(documentId: string) {
  const [openDocument, setOpenDocument] = useState<OpenDocument | null>(null);

  useEffect(() => {
    let isCurrent = true;
    void loadDocument(documentId).then((loaded) => isCurrent && setOpenDocument(loaded));
    return () => {
      isCurrent = false;
    };
  }, [documentId]);

  return openDocument;
}
