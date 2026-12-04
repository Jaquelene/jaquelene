import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useRef } from "react";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { DocumentList } from "#renderer/documents/document-list.tsx";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";

export function DocumentsSidebar() {
  useReturnShortcut();
  const openNewDocument = useOpenNewDocument();
  const newDocument = useRef<HTMLButtonElement>(null);

  return (
    <Nav.Root aria-label="Documents">
      <Nav.Item render={<button ref={newDocument} type="button" />} onClick={openNewDocument}>
        <HugeiconsIcon icon={FilePlusIcon} />
        New document
      </Nav.Item>
      <DocumentList focusWhenEmpty={newDocument} />
    </Nav.Root>
  );
}
