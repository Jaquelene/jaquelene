import { writeFile } from "node:fs/promises";
import path from "node:path";
import { encodePng, extensionOf, imageExtensions } from "@jaquelene/imaging";
import { Effect } from "effect";
import { clipboard, ClipboardItem } from "electron";
import { AssetNotFound, type NamedAsset } from "#bridge/assets.ts";
import { showSaveDialog } from "#main/dialogs.ts";
import { ImageStore } from "#main/files/image-store.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const readAsset = Effect.fnUntraced(function* (assetId: string) {
  const imageStore = yield* ImageStore;
  const stored = yield* imageStore.read(assetId);
  return stored ?? (yield* new AssetNotFound());
});

function fileName(name: string, mime: string) {
  const file = path.parse(name.trim() || "Image");
  const extension = extensionOf(mime);
  if (!extension) return file.base;
  const hasImageExtension = imageExtensions.includes(file.ext.slice(1).toLowerCase());
  return `${hasImageExtension ? file.name : file.base}.${extension}`;
}

export const saveAsset = Effect.fnUntraced(function* ({ id, name }: NamedAsset) {
  const { mime, data } = yield* readAsset(id);
  const { filePath } = yield* Effect.promise(() =>
    showSaveDialog({ defaultPath: fileName(name, mime) }),
  );
  if (filePath) yield* Effect.orDie(tryStorage(() => writeFile(filePath, data)));
});

export const copyAsset = Effect.fnUntraced(function* (assetId: string) {
  const { data } = yield* readAsset(assetId);
  const png = yield* Effect.promise(() => encodePng(data));
  const item = new ClipboardItem({
    "image/png": new Blob([new Uint8Array(png)], { type: "image/png" }),
  });
  yield* Effect.promise(() => clipboard.write([item]));
});
