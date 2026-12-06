import { useRouter } from "@tanstack/react-router";
import type { EntrySummary } from "#bridge/entries.ts";
import { folderTrail } from "#bridge/folders.ts";
import { forgetItemPages } from "#renderer/app-shell/section-pages.ts";
import { deleteEntries } from "#renderer/files/entries.ts";
import { describeFileUsage } from "#renderer/files/file-usage.ts";
import { folderLink, folders, useOpenFolderId } from "#renderer/files/folders.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";
import { useCloseFile, useShowFile, useViewedFileId } from "#renderer/viewer/viewer-history.ts";
import { findRemainingNeighbor } from "#renderer/viewer/viewer-listing.ts";

function describeContents(items: readonly ListItem[]) {
  return items.length === 1
    ? " Everything in it is deleted too."
    : " Everything in them is deleted too.";
}

async function describeMixed(items: readonly ListItem[]) {
  return describeContents(items) + (await describeFileUsage(items));
}

const deletePrompts = {
  files: createDeletePrompt("file", describeFileUsage),
  folders: createDeletePrompt("folder", describeContents),
  items: createDeletePrompt("item", describeMixed),
};

export function deletePromptFor(entries: readonly EntrySummary[]) {
  if (entries.every(({ kind }) => kind === "folder")) return deletePrompts.folders;
  if (entries.every(({ kind }) => kind !== "folder")) return deletePrompts.files;
  return deletePrompts.items;
}

function useLeaveDeleted() {
  const router = useRouter();
  const openFolderId = useOpenFolderId();
  const viewedFileId = useViewedFileId();
  const showFile = useShowFile();
  const closeFile = useCloseFile();

  function leaveViewedFile(deleted: ReadonlySet<string>) {
    if (viewedFileId === undefined || !deleted.has(viewedFileId)) return;
    const neighbor = findRemainingNeighbor(viewedFileId, deleted);
    if (neighbor === undefined) closeFile();
    else showFile(neighbor);
  }

  return async (ids: readonly string[]) => {
    const deleted = new Set(ids);
    const trail = folderTrail(folders.get() ?? [], openFolderId);
    const firstDeleted = trail.findIndex(({ id }) => deleted.has(id));
    if (firstDeleted >= 0) {
      await router.navigate({ ...folderLink(trail[firstDeleted - 1]?.id ?? null), replace: true });
    } else {
      leaveViewedFile(deleted);
    }
    forgetItemPages(router, "folderId", ids);
  };
}

export function DeleteEntriesDialog() {
  const leaveDeleted = useLeaveDeleted();

  async function deleteAll(ids: readonly string[]) {
    await leaveDeleted(ids);
    await deleteEntries(ids);
  }

  return Object.values(deletePrompts).map((deletePrompt, index) => (
    <DeleteDialog key={index} deletePrompt={deletePrompt} onDelete={deleteAll} />
  ));
}
