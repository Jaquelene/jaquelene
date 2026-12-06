import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { EmptyState } from "#renderer/empty-state.tsx";
import { pickAddActions, useAddActions } from "#renderer/files/add-actions.tsx";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { filesIcon } from "#renderer/files/files-icon.ts";
import { useRevealFiles } from "#renderer/files/files-view.ts";

export function NoFiles({ folderId }: { folderId: string | null }) {
  const actions = useAddActions({ folderId, onAdded: useRevealFiles(folderId) });
  const isRoot = folderId === null;

  return (
    <EmptyState
      icon={isRoot ? filesIcon : entryIcons.folder}
      title={isRoot ? "No files yet" : "This folder is empty"}
      hint="Write a document, import or generate images, or drop images anywhere on this page."
    >
      <div className="flex gap-2">
        {pickAddActions(
          actions,
          isRoot ? ["document", "import", "generate"] : ["document", "import"],
        ).map(({ id, label, icon, run }) => (
          <Button key={id} onClick={run}>
            <HugeiconsIcon icon={icon} />
            {label}
          </Button>
        ))}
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
