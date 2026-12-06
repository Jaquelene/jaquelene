import { Stream } from "effect";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const fileUsage = createLiveValue((backend) =>
  backend.WatchImages().pipe(Stream.mapEffect(() => backend.GetFileUsage())),
);

export function renameFile(id: string, name: string) {
  return callBackend((backend) => backend.RenameFile({ id, name }));
}

export function moveFiles(fileIds: readonly string[], folderId: string | null) {
  return callBackend((backend) => backend.MoveFiles({ fileIds, folderId }));
}

export function deleteFiles(fileIds: readonly string[]) {
  return callBackend((backend) => backend.DeleteFiles({ fileIds }));
}
