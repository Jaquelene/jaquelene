import { Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

export const Folder = Schema.Struct({
  id: Schema.String,
  parentId: Schema.NullOr(Schema.String),
  name: Schema.String,
  createdAt: Schema.Number,
});
export type Folder = typeof Folder.Type;

export function getFolderName({ name }: Pick<Folder, "name">) {
  return name.trim() || "Untitled folder";
}

export function folderTrail(folders: readonly Folder[], folderId: string | null) {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const trail: Folder[] = [];
  for (let folder = folderId === null ? undefined : byId.get(folderId); folder;) {
    if (trail.includes(folder)) break;
    trail.unshift(folder);
    folder = folder.parentId === null ? undefined : byId.get(folder.parentId);
  }
  return trail;
}

export function createFolderPaths(folders: readonly Folder[]) {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const paths = new Map<string, string>();

  function pathOf(folderId: string | null): string {
    const folder = folderId === null ? undefined : byId.get(folderId);
    if (!folder) return "";
    const known = paths.get(folder.id);
    if (known !== undefined) return known;
    paths.set(folder.id, "");
    const parent = pathOf(folder.parentId);
    const path = parent === "" ? getFolderName(folder) : `${parent} / ${getFolderName(folder)}`;
    paths.set(folder.id, path);
    return path;
  }

  return pathOf;
}

export function folderSubtree(folders: readonly Folder[], folderIds: Iterable<string>) {
  const subtree = new Set(folderIds);
  for (let grew = true; grew;) {
    grew = false;
    for (const { id, parentId } of folders) {
      if (parentId !== null && subtree.has(parentId) && !subtree.has(id)) {
        subtree.add(id);
        grew = true;
      }
    }
  }
  return subtree;
}

const FolderTargets = { folderIds: Schema.Array(Schema.String) };
const Placement = { name: Schema.String, parentId: Schema.NullOr(Schema.String) };

export class FolderRpcs extends RpcGroup.make(
  Rpc.make("WatchFolders", { success: Schema.Array(Folder), stream: true }),
  Rpc.make("CreateFolder", { payload: Placement, success: Schema.String }),
  Rpc.make("EnsureFolder", { payload: Placement, success: Schema.String }),
  Rpc.make("RenameFolder", { payload: { id: Schema.String, name: Schema.String } }),
  Rpc.make("MoveFolders", {
    payload: { ...FolderTargets, parentId: Schema.NullOr(Schema.String) },
  }),
  Rpc.make("DeleteFolders", { payload: FolderTargets }),
) {}
