import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import FilePlusIcon from "@hugeicons-pro/core-stroke-rounded/FilePlusIcon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { useStartImageChat } from "#renderer/assistant/new-chat-draft.ts";
import { useOpenNewDocument } from "#renderer/documents/use-open-new-document.ts";
import { EmptyState } from "#renderer/empty-state.tsx";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { filesIcon } from "#renderer/files/files-icon.ts";
import { useImportFiles } from "#renderer/files/files-view.ts";

export function NoFiles({ folderId }: { folderId: string | null }) {
  const openNewDocument = useOpenNewDocument();
  const importFiles = useImportFiles(folderId);
  const startImageChat = useStartImageChat();
  const isRoot = folderId === null;

  return (
    <EmptyState
      icon={isRoot ? filesIcon : entryIcons.folder}
      title={isRoot ? "No files yet" : "This folder is empty"}
      hint="Write a document, import or generate images, or drop images anywhere on this page."
    >
      <div className="flex gap-2">
        <Button onClick={() => void openNewDocument()}>
          <HugeiconsIcon icon={FilePlusIcon} />
          New document
        </Button>
        <Button onClick={importFiles}>
          <HugeiconsIcon icon={FolderOpenIcon} />
          Import files…
        </Button>
        {isRoot && (
          <Button onClick={() => startImageChat()}>
            <HugeiconsIcon icon={AiImageIcon} />
            Generate image…
          </Button>
        )}
      </div>
    </EmptyState>
  );
}

export function NoMatchingFiles({ onShowAll }: { onShowAll: () => void }) {
  return (
    <EmptyState icon={FilterHorizontalIcon} title="No files match" hint="Try another filter.">
      <Button onClick={onShowAll}>Show all files</Button>
    </EmptyState>
  );
}
