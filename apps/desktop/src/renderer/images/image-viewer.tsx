import { Dialog } from "@jaquelene/ui/dialog";
import type { ImageFile } from "#bridge/images.ts";
import { imageUrl } from "#renderer/images/images.ts";

export const imageViewer = Dialog.createHandle<ImageFile>();

export function ImageViewer() {
  return (
    <Dialog.Root handle={imageViewer}>
      {({ payload: image }) =>
        image && (
          <Dialog.Content className="w-fit">
            <Dialog.Title className="sr-only">{image.name}</Dialog.Title>
            <img
              src={imageUrl(image.id, image.width)}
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
