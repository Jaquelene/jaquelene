import type { EntrySummary } from "#bridge/entries.ts";
import { deleteDocuments, documents } from "#renderer/documents/documents.ts";
import { deleteFiles, moveFiles } from "#renderer/files/files.ts";
import { deleteFolders, folderLink, folders, moveFolders } from "#renderer/files/folders.ts";
import { fileLink } from "#renderer/viewer/viewer-history.ts";
import { forgetVisits } from "#renderer/visits.ts";

export function entryLink({ kind, id }: Pick<EntrySummary, "kind" | "id">) {
  return kind === "folder" ? folderLink(id) : fileLink(id);
}

function partition(ids: readonly string[], folderIds: ReadonlySet<string>) {
  return {
    folderIds: ids.filter((id) => folderIds.has(id)),
    fileIds: ids.filter((id) => !folderIds.has(id)),
  };
}

export async function moveEntries(ids: readonly string[], folderId: string | null) {
  const known = new Set((await folders.load()).map(({ id }) => id));
  const { folderIds, fileIds } = partition(ids, known);
  await Promise.all([
    folderIds.length > 0 && moveFolders(folderIds, folderId),
    fileIds.length > 0 && moveFiles(fileIds, folderId),
  ]);
}

export async function deleteEntries(ids: readonly string[]) {
  const [folderList, documentList] = await Promise.all([folders.load(), documents.load()]);
  const { folderIds, fileIds } = partition(ids, new Set(folderList.map(({ id }) => id)));
  const knownDocuments = new Set(documentList.map(({ id }) => id));
  const documentIds = fileIds.filter((id) => knownDocuments.has(id));
  const otherIds = fileIds.filter((id) => !knownDocuments.has(id));
  await Promise.all([
    folderIds.length > 0 && deleteFolders(folderIds),
    documentIds.length > 0 && deleteDocuments(documentIds),
    otherIds.length > 0 && deleteFiles(otherIds),
  ]);
  forgetVisits(ids);
}
