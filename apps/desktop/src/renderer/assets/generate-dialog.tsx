import { Dialog } from "@jaquelene/ui/dialog";
import type { ImageRequest } from "#bridge/assets.ts";
import { GenerateView } from "#renderer/assets/generate-view.tsx";
import { generateImage } from "#renderer/assets/image-jobs.ts";

export interface GenerateRequest {
  references: readonly string[];
}

export const generateDialog = Dialog.createHandle<GenerateRequest>();

function generate(request: ImageRequest) {
  generateDialog.close();
  void generateImage(request);
}

export function GenerateDialog() {
  return (
    <Dialog.Root handle={generateDialog}>
      {({ payload }) =>
        payload && (
          <Dialog.Content className="flex h-[60vh] w-[min(40rem,85vw)] flex-col">
            <Dialog.Title className="sr-only">Generate an image</Dialog.Title>
            <GenerateView references={payload.references} onGenerate={generate} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}
