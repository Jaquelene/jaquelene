import AiImageIcon from "@hugeicons-pro/core-stroke-rounded/AiImageIcon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { useStartImageChat } from "#renderer/assistant/new-chat-draft.ts";
import { EmptyState } from "#renderer/empty-state.tsx";
import { filesIcon } from "#renderer/files/files-icon.ts";
import { useImportFiles } from "#renderer/files/files-view.ts";

export function NoFiles() {
  const importFiles = useImportFiles();
  const startImageChat = useStartImageChat();
  return (
    <EmptyState
      icon={filesIcon}
      title="No files yet"
      hint="Import or generate images, or drop them anywhere on this page."
    >
      <div className="flex gap-2">
        <Button onClick={importFiles}>
          <HugeiconsIcon icon={FolderOpenIcon} />
          Import files…
        </Button>
        <Button onClick={() => startImageChat()}>
          <HugeiconsIcon icon={AiImageIcon} />
          Generate image…
        </Button>
      </div>
    </EmptyState>
  );
}

export function NoMatchingFiles({ onShowAll }: { onShowAll: () => void }) {
  return (
    <EmptyState
      icon={FilterHorizontalIcon}
      title="No files match"
      hint="Try another search or filter."
    >
      <Button onClick={onShowAll}>Show all files</Button>
    </EmptyState>
  );
}
