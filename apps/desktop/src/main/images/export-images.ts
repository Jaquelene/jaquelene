import { writeFile } from "node:fs/promises";
import path from "node:path";
import { encodePng, extensionOf, imageExtensions } from "@jaquelene/imaging";
import { Effect } from "effect";
import { clipboard, ClipboardItem } from "electron";
import { type NamedFile } from "#bridge/files.ts";
import { ImageNotFound } from "#bridge/images.ts";
import { showSaveDialog } from "#main/dialogs.ts";
import { ImageStore } from "#main/files/image-store.ts";
import { tryStorage } from "#main/storage/storage-error.ts";

const readImage = Effect.fnUntraced(function* (id: string) {
  const imageStore = yield* ImageStore;
  const stored = yield* imageStore.read(id);
  return stored ?? (yield* new ImageNotFound());
});

function fileName(name: string, mime: string) {
  const file = path.parse(name.trim() || "Image");
  const extension = extensionOf(mime);
  if (!extension) return file.base;
  const hasImageExtension = imageExtensions.includes(file.ext.slice(1).toLowerCase());
  return `${hasImageExtension ? file.name : file.base}.${extension}`;
}

export const exportImage = Effect.fnUntraced(function* ({ id, name }: NamedFile) {
  const { mime, data } = yield* readImage(id);
  const { filePath } = yield* Effect.promise(() =>
    showSaveDialog({ defaultPath: fileName(name, mime) }),
  );
  if (filePath) yield* Effect.orDie(tryStorage(() => writeFile(filePath, data)));
});

export const copyImage = Effect.fnUntraced(function* (id: string) {
  const { data } = yield* readImage(id);
  const png = yield* Effect.promise(() => encodePng(data));
  const item = new ClipboardItem({
    "image/png": new Blob([new Uint8Array(png)], { type: "image/png" }),
  });
  yield* Effect.promise(() => clipboard.write([item]));
});
