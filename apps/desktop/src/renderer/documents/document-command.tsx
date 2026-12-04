import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { getDocumentName, type ListedDocument } from "#bridge/documents.ts";

export function toDocumentCommand({ id, name, folder }: ListedDocument, run: () => void) {
  return {
    id,
    label: getDocumentName({ name }),
    ...(folder !== null && { detail: folder, keywords: [folder] }),
    icon: <HugeiconsIcon icon={FileTextIcon} />,
    run,
  };
}
