import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useRef } from "react";
import { BackToApp } from "#renderer/app-shell/back-to-app.tsx";
import { DocumentList } from "#renderer/documents/document-list.tsx";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";

export function LibrarySidebar() {
  const openNewDocument = useOpenNewDocument();
  const newDocument = useRef<HTMLButtonElement>(null);

  return (
    <Nav.Root aria-label="Library">
      <BackToApp />
      <Nav.Item render={<button ref={newDocument} type="button" />} onClick={openNewDocument}>
        <HugeiconsIcon icon={NoteAddIcon} />
        New document
      </Nav.Item>
      <DocumentList focusWhenEmpty={newDocument} />
    </Nav.Root>
  );
}
