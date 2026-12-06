import { useEffect, useState } from "react";
import type { Provenance } from "#bridge/files.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { loadDocument, type OpenDocument } from "#renderer/documents/documents.ts";
import { imageFiles } from "#renderer/images/images.ts";

interface Viewed {
  readonly id: string;
  readonly provenance: Provenance | null;
}

export type ViewedFile =
  | (Viewed & { readonly kind: "image" })
  | (Viewed & { readonly kind: "document"; readonly openDocument: OpenDocument });

async function openFile(id: string): Promise<ViewedFile | null> {
  const [images, provenance] = await Promise.all([
    imageFiles.load(),
    callBackend((backend) => backend.GetFileProvenance({ id })),
  ]);
  if (images.some((image) => image.id === id)) return { kind: "image", id, provenance };
  const openDocument = await loadDocument(id);
  return openDocument && { kind: "document", id, provenance, openDocument };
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
