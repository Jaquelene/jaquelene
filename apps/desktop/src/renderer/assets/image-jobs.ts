import { toasts } from "@jaquelene/ui/toast";
import { Effect } from "effect";
import { useEffect, useEffectEvent } from "react";
import type { ImageFailureReason, ImageJob, ImageRequest, NamedAsset } from "#bridge/assets.ts";
import { assets } from "#renderer/assets/assets.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import { createStore } from "#renderer/store.ts";

export const imageJobs = createLiveValue((backend) => backend.WatchImageJobs());

export const noImageJobs: readonly ImageJob[] = [];

export const arrivingImages = createStore<ReadonlySet<string>>(new Set());

const madeListeners = new Set<(image: NamedAsset) => void>();

const failures: Record<ImageFailureReason, string> = {
  CannotMakeImages: "This model can’t make images. Choose another one.",
  MissingImage: "One of its reference images is gone.",
  UnsupportedAsset: "The image couldn’t be saved.",
  Setup: "The model’s provider isn’t set up to make images.",
  UsageLimit: "The provider’s image limit or credits ran out.",
  RateLimited: "Too many images were requested. Try again in a moment.",
  Blocked: "The provider blocked this image.",
  Unavailable: "Image generation is unavailable right now.",
  Failed: "Something went wrong. Try again.",
};

function report(title: string) {
  toasts.add({ title });
  return null;
}

export async function generateImage(request: ImageRequest) {
  const image = await callBackend((backend) =>
    backend
      .GenerateImage(request)
      .pipe(
        Effect.catchTag("ImageNotMade", ({ name, reason }) =>
          Effect.sync(() => report(`Couldn’t make “${name}”. ${failures[reason]}`)),
        ),
      ),
  ).catch(() => report("Couldn’t make the image."));
  if (!image) return;
  const isShown = assets.get()?.some(({ id }) => id === image.id);
  if (!isShown) arrivingImages.set(new Set(arrivingImages.get()).add(image.id));
  for (const listener of madeListeners) listener(image);
}

export function settleArrival(assetId: string) {
  const arriving = new Set(arrivingImages.get());
  if (arriving.delete(assetId)) arrivingImages.set(arriving);
}

export function useImageMade(onMade: (image: NamedAsset) => void) {
  const handleMade = useEffectEvent(onMade);

  useEffect(() => {
    const listener = (image: NamedAsset) => handleMade(image);
    madeListeners.add(listener);
    return () => {
      madeListeners.delete(listener);
    };
  }, []);
}
