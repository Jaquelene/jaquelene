import { Nav } from "@jaquelene/ui/nav";
import { Shell } from "@jaquelene/ui/shell";
import { useRef } from "react";
import { CreateButton } from "#renderer/app-shell/create-button.tsx";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { DocumentList } from "#renderer/documents/document-list.tsx";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";

export function DocumentsSidebar() {
  useReturnShortcut();
  const openNewDocument = useOpenNewDocument();
  const newDocument = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Shell.SidebarHeader title="Documents">
        <CreateButton
          ref={newDocument}
          label="New document"
          onClick={() => void openNewDocument()}
        />
      </Shell.SidebarHeader>
      <Nav.Root aria-label="Documents">
        <DocumentList focusWhenEmpty={newDocument} />
      </Nav.Root>
    </>
  );
}
