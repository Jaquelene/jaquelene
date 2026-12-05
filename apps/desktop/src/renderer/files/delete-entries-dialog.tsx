import { useRouter } from "@tanstack/react-router";
import type { EntrySummary } from "#bridge/entries.ts";
import { folderTrail } from "#bridge/folders.ts";
import { forgetItemPages } from "#renderer/app-shell/section-pages.ts";
import { closeDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { documents } from "#renderer/documents/documents.ts";
import { deleteEntries } from "#renderer/files/entries.ts";
import { describeFileUsage } from "#renderer/files/file-usage.ts";
import { folderLink, folders, useOpenFolderId } from "#renderer/files/folders.ts";
import { useOpenFileId } from "#renderer/files/use-open-file.ts";
import { imageFiles } from "#renderer/images/images.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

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
  const openFileId = useOpenFileId();
  const openFolderId = useOpenFolderId();

  return async (ids: readonly string[]) => {
    const deleted = new Set(ids);
    const openFile =
      openFileId === undefined
        ? undefined
        : [...(documents.get() ?? []), ...(imageFiles.get() ?? [])].find(
            ({ id }) => id === openFileId,
          );
    const shownFolderId = openFile ? openFile.folderId : openFolderId;
    const trail = folderTrail(folders.get() ?? [], shownFolderId);
    const firstDeleted = trail.findIndex(({ id }) => deleted.has(id));
    if (firstDeleted >= 0) {
      await router.navigate({ ...folderLink(trail[firstDeleted - 1]?.id ?? null), replace: true });
    } else if (openFile && deleted.has(openFile.id)) {
      await router.navigate({ ...folderLink(openFile.folderId), replace: true });
    }
    forgetItemPages(router, "fileId", ids);
    forgetItemPages(router, "folderId", ids);
  };
}

export function DeleteEntriesDialog() {
  const leaveDeleted = useLeaveDeleted();

  async function deleteAll(ids: readonly string[]) {
    await leaveDeleted(ids);
    await deleteEntries(ids);
    closeDocumentDialog();
  }

  return Object.values(deletePrompts).map((deletePrompt, index) => (
    <DeleteDialog key={index} deletePrompt={deletePrompt} onDelete={deleteAll} />
  ));
}
