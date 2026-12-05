import { readFile } from "node:fs/promises";
import path from "node:path";
import { imageExtensions } from "@jaquelene/imaging/formats";
import { Effect } from "effect";
import type { ImportedAssets, NamedAsset } from "#bridge/assets.ts";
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

export const importAssets = Effect.gen(function* () {
  const imageStore = yield* ImageStore;
  const files = yield* chooseFiles;
  const imported: { added: NamedAsset[]; rejected: string[] } = { added: [], rejected: [] };
  for (const file of files) {
    const name = path.basename(file);
    const id = yield* tryStorage(() => readFile(file)).pipe(
      Effect.flatMap((bytes) => imageStore.add(bytes, name, null)),
      Effect.orElseSucceed(() => null),
    );
    if (id) imported.added.push({ id, name });
    else imported.rejected.push(name);
  }
  return imported satisfies ImportedAssets;
});
