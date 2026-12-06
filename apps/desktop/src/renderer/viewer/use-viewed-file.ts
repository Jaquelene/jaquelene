import { useEffect, useState } from "react";
import { loadDocument, type OpenDocument } from "#renderer/documents/documents.ts";
import { imageFiles } from "#renderer/images/images.ts";

export type ViewedFile =
  | { readonly kind: "image"; readonly id: string }
  | { readonly kind: "document"; readonly id: string; readonly openDocument: OpenDocument };

async function openFile(fileId: string): Promise<ViewedFile | null> {
  if ((await imageFiles.load()).some(({ id }) => id === fileId)) {
    return { kind: "image", id: fileId };
  }
  const openDocument = await loadDocument(fileId);
  return openDocument && { kind: "document", id: fileId, openDocument };
}

export function useViewedFile(fileId: string) {
  const [viewed, setViewed] = useState<ViewedFile | null>();

  useEffect(() => {
    let isCurrent = true;
    const show = (file: ViewedFile | null) => {
      if (isCurrent) setViewed(file);
    };
    openFile(fileId).then(show, () => show(null));
    return () => {
      isCurrent = false;
    };
  }, [fileId]);

  return viewed;
}
