import { toasts } from "@jaquelene/ui/toast";
import { Effect } from "effect";
import { type NamedFile } from "#bridge/files.ts";
import { fitRenditionSize, imageScheme, maxImageBytes } from "#bridge/images.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const imageFiles = createLiveValue((backend) => backend.WatchImages());

export function imageUrl(imageId: string, size: number) {
  return `${imageScheme}://${imageId}?size=${fitRenditionSize(size * window.devicePixelRatio)}`;
}

function reportRejected(names: readonly string[]) {
  if (names.length === 0) return;
  toasts.add({
    title: `Couldn’t add ${names.join(", ")}. Use a PNG, JPEG, WebP or GIF under 20 MB.`,
  });
}

async function addFile(file: File, folderId: string | null): Promise<NamedFile | null> {
  if (file.size > maxImageBytes) return null;
  const { name } = file;
  const bytes = new Uint8Array(await file.arrayBuffer());
  return callBackend((backend) =>
    backend.AddImage({ bytes, name, folderId }).pipe(
      Effect.map((id) => ({ id, name })),
      Effect.orElseSucceed(() => null),
    ),
  );
}

export async function addImageFiles(files: readonly File[], folderId: string | null = null) {
  const added = await Promise.all(files.map((file) => addFile(file, folderId)));
  reportRejected(files.filter((_, index) => added[index] === null).map(({ name }) => name));
  return added.filter((image) => image !== null);
}

async function readClipboardImages() {
  const items = await navigator.clipboard.read();
  return Promise.all(
    items.flatMap((item) => {
      const type = item.types.find((candidate) => candidate.startsWith("image/"));
      if (!type) return [];
      const name = `image.${type.slice("image/".length)}`;
      return [item.getType(type).then((blob) => new File([blob], name, { type }))];
    }),
  );
}

export async function addClipboardImages(folderId: string | null = null) {
  const files = await readClipboardImages().catch(() => undefined);
  if (files && files.length > 0) return addImageFiles(files, folderId);
  toasts.add({
    title: files ? "There’s no image to paste. Copy one first." : "Couldn’t read the clipboard.",
  });
  return [];
}

export async function importImages(folderId: string | null = null) {
  const { added, rejected } = await callBackend((backend) => backend.ImportImages({ folderId }));
  reportRejected(rejected);
  return added;
}
