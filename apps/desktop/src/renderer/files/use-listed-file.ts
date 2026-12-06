import { useDocumentSummary } from "#renderer/documents/documents.ts";
import { imageFiles } from "#renderer/images/images.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function useListedFile(fileId: string | undefined) {
  const document = useDocumentSummary(fileId);
  const image = useStoreSelection(imageFiles, (list) => list?.find(({ id }) => id === fileId));
  if (document) return { kind: "document" as const, ...document };
  return image && { kind: "image" as const, ...image };
}
