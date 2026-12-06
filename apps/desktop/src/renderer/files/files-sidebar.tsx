import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import FolderAddIcon from "@hugeicons-pro/core-stroke-rounded/FolderAddIcon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { useReturnShortcut } from "#renderer/app-shell/use-return-shortcut.ts";
import { useStartImageChat } from "#renderer/assistant/new-chat-draft.ts";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";
import { useImportFiles } from "#renderer/files/files-view.ts";
import { useNewFolder } from "#renderer/files/use-new-folder.ts";
import { useCurrentFolderId } from "#renderer/files/use-open-file.ts";

export function FilesSidebar() {
  useReturnShortcut();
  const openNewDocument = useOpenNewDocument();
  const newFolder = useNewFolder();
  const importFiles = useImportFiles(useCurrentFolderId());
  const startImageChat = useStartImageChat();

  return (
    <Nav.Root aria-label="Files">
      <Nav.Item render={<button type="button" />} onClick={() => void openNewDocument()}>
        <HugeiconsIcon icon={FilePlusIcon} />
        New document
      </Nav.Item>
      <Nav.Item render={<button type="button" />} onClick={newFolder}>
        <HugeiconsIcon icon={FolderAddIcon} />
        New folder…
      </Nav.Item>
      <Nav.Item render={<button type="button" />} onClick={importFiles}>
        <HugeiconsIcon icon={FolderOpenIcon} />
        Import files…
      </Nav.Item>
      <Nav.Item render={<button type="button" />} onClick={() => startImageChat()}>
        <HugeiconsIcon icon={AiImageIcon} />
        Generate image…
      </Nav.Item>
    </Nav.Root>
  );
}
