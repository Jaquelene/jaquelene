import { Dialog } from "@jaquelene/ui/dialog";
import type { NamedAsset } from "#bridge/assets.ts";
import { ImageStudio } from "#renderer/assets/image-studio.tsx";

export interface GenerateRequest {
  keepLabel: string;
  onKeep: (image: NamedAsset) => void;
}

export const generateDialog = Dialog.createHandle<GenerateRequest>();

const noReferences: readonly string[] = [];

export function GenerateDialog() {
  return (
    <Dialog.Root handle={generateDialog}>
      {({ payload }) =>
        payload && (
          <Dialog.Content className="flex h-[85vh] w-[min(48rem,85vw)] flex-col">
            <Dialog.Title className="sr-only">Generate an image</Dialog.Title>
            <ImageStudio
              references={noReferences}
              keepLabel={payload.keepLabel}
              canAttachImages
              onKeep={payload.onKeep}
            />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}
