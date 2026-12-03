import { toasts } from "@jaquelene/ui/toast";
import { Effect } from "effect";
import { maxAssetBytes } from "#bridge/assets.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const assets = createLiveValue((backend) => backend.WatchAssets());

function reportRejected(names: readonly string[]) {
  if (names.length === 0) return;
  toasts.add({
    title: `Couldn’t add ${names.join(", ")}. Use a PNG, JPEG, WebP or GIF under 20 MB.`,
  });
}

async function addFile(file: File) {
  if (file.size > maxAssetBytes) return null;
  const bytes = new Uint8Array(await file.arrayBuffer());
  return callBackend((backend) =>
    backend.AddAsset({ bytes, name: file.name }).pipe(Effect.orElseSucceed(() => null)),
  );
}

export async function addImageFiles(files: readonly File[]) {
  const ids = await Promise.all(files.map(addFile));
  reportRejected(files.filter((_, index) => ids[index] === null).map(({ name }) => name));
  return ids.findLast((id) => id !== null) ?? undefined;
}

export async function importImages() {
  const { added, rejected } = await callBackend((backend) => backend.ImportAssets());
  reportRejected(rejected);
  return added.at(-1);
}
