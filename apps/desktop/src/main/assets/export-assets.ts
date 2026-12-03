import { writeFile } from "node:fs/promises";
import path from "node:path";
import { encodePng } from "@jaquelene/imaging";
import { Effect } from "effect";
import { clipboard, ClipboardItem } from "electron";
import { AssetNotFound, type NamedAsset } from "#bridge/assets.ts";
import { Assets } from "#main/assets/assets.ts";
import { imageExtensions } from "#main/assets/import-assets.ts";
import { showSaveDialog } from "#main/dialogs.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const extensions: Readonly<Record<string, string>> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

const readAsset = Effect.fnUntraced(function* (assetId: string) {
  const assets = yield* Assets;
  const stored = yield* assets.read(assetId);
  return stored ?? (yield* new AssetNotFound());
});

function fileName(name: string, mime: string) {
  const base = name.trim() || "Image";
  const extension = path.extname(base).slice(1).toLowerCase();
  return imageExtensions.includes(extension) ? base : `${base}.${extensions[mime]}`;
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
