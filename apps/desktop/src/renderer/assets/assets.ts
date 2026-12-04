import { toasts } from "@jaquelene/ui/toast";
import { Effect, Stream } from "effect";
import {
  type Asset,
  assetScheme,
  type AssetUsage,
  maxAssetBytes,
  type NamedAsset,
} from "#bridge/assets.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { search } from "#renderer/search.ts";

export const assets = createLiveValue((backend) => backend.WatchAssets());

export const assetUsage = createLiveValue((backend) =>
  backend.WatchAssets().pipe(Stream.mapEffect(() => backend.GetAssetUsage())),
);

export type UsageByAsset = Readonly<Record<string, AssetUsage>>;

const noUsage: AssetUsage = { covers: [], documents: [], chats: [], campaignIds: [] };

export function usageOf(usage: UsageByAsset, assetId: string) {
  return usage[assetId] ?? noUsage;
}

export function assetUrl(assetId: string, size: number) {
  return `${assetScheme}://${assetId}?size=${Math.ceil(size * window.devicePixelRatio)}`;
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

export function renameImage(image: NamedAsset) {
  callBackend((backend) => backend.RenameAsset(image)).catch(() =>
    toasts.add({ title: "Couldn’t rename the image" }),
  );
}

export async function deleteImages(assetIds: readonly string[]) {
  await callBackend((backend) => backend.DeleteAssets({ assetIds }));
}

export function getImageName({ name }: Pick<NamedAsset, "name">) {
  return name.trim() || "Untitled image";
}

export function searchImages(images: readonly Asset[], query: string) {
  if (!query) return images;
  const labeled = images.map((image) => ({ label: image.name, image }));
  return search(labeled, query).map(({ image }) => image);
}
