import { toasts } from "@jaquelene/ui/toast";
import { Effect, Stream } from "effect";
import { assetScheme, fitRenditionSize, maxAssetBytes, type NamedAsset } from "#bridge/assets.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const assets = createLiveValue((backend) => backend.WatchAssets());

export const assetUsage = createLiveValue((backend) =>
  backend.WatchAssets().pipe(Stream.mapEffect(() => backend.GetAssetUsage())),
);

export function assetUrl(assetId: string, size: number) {
  return `${assetScheme}://${assetId}?size=${fitRenditionSize(size * window.devicePixelRatio)}`;
}

function reportRejected(names: readonly string[]) {
  if (names.length === 0) return;
  toasts.add({
    title: `Couldn’t add ${names.join(", ")}. Use a PNG, JPEG, WebP or GIF under 20 MB.`,
  });
}

async function addFile(file: File): Promise<NamedAsset | null> {
  if (file.size > maxAssetBytes) return null;
  const { name } = file;
  const bytes = new Uint8Array(await file.arrayBuffer());
  return callBackend((backend) =>
    backend.AddAsset({ bytes, name }).pipe(
      Effect.map((id) => ({ id, name })),
      Effect.orElseSucceed(() => null),
    ),
  );
}

export async function addImageFiles(files: readonly File[]) {
  const added = await Promise.all(files.map(addFile));
  reportRejected(files.filter((_, index) => added[index] === null).map(({ name }) => name));
  return added.filter((asset) => asset !== null);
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

export async function addClipboardImages() {
  const files = await readClipboardImages().catch(() => undefined);
  if (files && files.length > 0) return addImageFiles(files);
  toasts.add({
    title: files ? "There’s no image to paste. Copy one first." : "Couldn’t read the clipboard.",
  });
  return [];
}

export async function importImages() {
  const { added, rejected } = await callBackend((backend) => backend.ImportAssets());
  reportRejected(rejected);
  return added;
}

export function renameFile(id: string, name: string) {
  return callBackend((backend) => backend.RenameAsset({ id, name }));
}

export async function deleteFiles(assetIds: readonly string[]) {
  await callBackend((backend) => backend.DeleteAssets({ assetIds }));
}
