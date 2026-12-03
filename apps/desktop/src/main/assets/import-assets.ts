import { readFile } from "node:fs/promises";
import path from "node:path";
import { Effect } from "effect";
import { BrowserWindow, dialog } from "electron";
import type { ImportedAssets, NamedAsset } from "#bridge/assets.ts";
import { Assets } from "#main/assets/assets.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const imageExtensions = ["png", "jpg", "jpeg", "webp", "gif"];

const chooseFiles = Effect.promise(async () => {
  const options: Electron.OpenDialogOptions = {
    properties: ["openFile", "multiSelections"],
    filters: [{ name: "Images", extensions: imageExtensions }],
  };
  const window = BrowserWindow.getFocusedWindow();
  const { filePaths } = await (window
    ? dialog.showOpenDialog(window, options)
    : dialog.showOpenDialog(options));
  return filePaths;
});

export const importAssets = Effect.gen(function* () {
  const assets = yield* Assets;
  const files = yield* chooseFiles;
  const imported: { added: NamedAsset[]; rejected: string[] } = { added: [], rejected: [] };
  for (const file of files) {
    const name = path.basename(file);
    const id = yield* tryStorage(() => readFile(file)).pipe(
      Effect.flatMap((bytes) => assets.add(bytes, name)),
      Effect.orElseSucceed(() => null),
    );
    if (id) imported.added.push({ id, name });
    else imported.rejected.push(name);
  }
  return imported satisfies ImportedAssets;
});
