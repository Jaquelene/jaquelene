import { readFile } from "node:fs/promises";
import path from "node:path";
import { imageExtensions } from "@jaquelene/imaging/formats";
import { Effect } from "effect";
import { type NamedFile } from "#bridge/files.ts";
import type { ImportedImages } from "#bridge/images.ts";
import { showOpenDialog } from "#main/dialogs.ts";
import { ImageStore } from "#main/files/image-store.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const chooseFiles = Effect.promise(async () => {
  const { filePaths } = await showOpenDialog({
    properties: ["openFile", "multiSelections"],
    filters: [{ name: "Images", extensions: imageExtensions }],
  });
  return filePaths;
});

export const importImages = Effect.fnUntraced(function* (folderId: string | null) {
  const imageStore = yield* ImageStore;
  const files = yield* chooseFiles;
  const imported: { added: NamedFile[]; rejected: string[] } = { added: [], rejected: [] };
  for (const file of files) {
    const name = path.basename(file);
    const id = yield* tryStorage(() => readFile(file)).pipe(
      Effect.flatMap((bytes) => imageStore.add(bytes, name, { folderId, provenance: null })),
      Effect.orElseSucceed(() => null),
    );
    if (id) imported.added.push({ id, name });
    else imported.rejected.push(name);
  }
  return imported satisfies ImportedImages;
});
