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
  const files = items.flatMap((item) => {
    const type = item.types.find((candidate) => candidate.startsWith("image/"));
    if (!type) return [];
    return [
      item
        .getType(type)
        .then((blob) => new File([blob], `image.${type.slice("image/".length)}`, { type })),
    ];
  });
  return Promise.all(files);
}

export async function pasteImages() {
  const files = await readClipboardImages().catch(() => []);
  if (files.length > 0) return addImageFiles(files);
  toasts.add({ title: "There’s no image to paste. Copy one first." });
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
