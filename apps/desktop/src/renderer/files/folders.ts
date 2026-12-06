import { linkOptions, useParams } from "@tanstack/react-router";
import { useMemo } from "react";
import { createFolderPaths, folderTrail, getFolderName } from "#bridge/folders.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { useStore } from "#renderer/store.ts";

export const rootFolderName = "Files";

export const folders = createLiveValue((backend) => backend.WatchFolders());

export function folderLink(folderId: string | null) {
  return folderId === null
    ? linkOptions({ to: "/files" })
    : linkOptions({ to: "/files/folders/$folderId", params: { folderId } });
}

export function useOpenFolderId() {
  return useParams({ strict: false, select: ({ folderId }) => folderId ?? null });
}

export function useFolderTrail(folderId: string | null) {
  const list = useStore(folders);
  return useMemo(() => folderTrail(list ?? [], folderId), [list, folderId]);
}

export function useFolderName(folderId: string | null) {
  const folder = useFolderTrail(folderId).at(-1);
  return folder ? getFolderName(folder) : rootFolderName;
}

export function useFolderPath() {
  const list = useStore(folders);
  return useMemo(() => createFolderPaths(list ?? []), [list]);
}

export function createFolder(name: string, parentId: string | null) {
  return callBackend((backend) => backend.CreateFolder({ name, parentId }));
}

export function ensureFolder(name: string, parentId: string | null) {
  return callBackend((backend) => backend.EnsureFolder({ name, parentId }));
}

export function renameFolder(id: string, name: string) {
  return callBackend((backend) => backend.RenameFolder({ id, name }));
}

export function moveFolders(folderIds: readonly string[], parentId: string | null) {
  return callBackend((backend) => backend.MoveFolders({ folderIds, parentId }));
}

export function deleteFolders(folderIds: readonly string[]) {
  return callBackend((backend) => backend.DeleteFolders({ folderIds }));
}
