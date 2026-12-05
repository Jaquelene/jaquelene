import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { EmptyState } from "#renderer/empty-state.tsx";
import { filesIcon } from "#renderer/files/files-icon.ts";
import { useImportFiles } from "#renderer/files/files-view.ts";

export function NoFiles() {
  const importFiles = useImportFiles();
  return (
    <EmptyState
      icon={filesIcon}
      title="No files yet"
      hint="Import files or drop them anywhere on this page."
    >
      <Button onClick={importFiles}>
        <HugeiconsIcon icon={FolderOpenIcon} />
        Import files…
      </Button>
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
