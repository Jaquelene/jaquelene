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

export async function importImages() {
  const { added, rejected } = await callBackend((backend) => backend.ImportAssets());
  reportRejected(rejected);
  return added;
}

export function renameFile(id: string, name: string) {
  callBackend((backend) => backend.RenameAsset({ id, name })).catch(() =>
    toasts.add({ title: "Couldn’t rename the file" }),
  );
}

export async function deleteFiles(assetIds: readonly string[]) {
  await callBackend((backend) => backend.DeleteAssets({ assetIds }));
}
