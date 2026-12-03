import { Dialog } from "@jaquelene/ui/dialog";
import type { Asset } from "#bridge/assets.ts";
import { assetUrl } from "#renderer/assets/assets.ts";

export const imageViewer = Dialog.createHandle<Asset>();

export function ImageViewer() {
  return (
    <Dialog.Root handle={imageViewer}>
      {({ payload: image }) =>
        image && (
          <Dialog.Content className="w-fit">
            <Dialog.Title className="sr-only">{image.name}</Dialog.Title>
            <img
              src={assetUrl(image.id, image.width)}
              alt={image.name}
              decoding="async"
              className="block max-h-[76vh] max-w-full object-contain"
            />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}
