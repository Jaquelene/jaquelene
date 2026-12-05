import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";

export function DialogClose({ children = "Cancel" }: { children?: string }) {
  return (
    <Dialog.Close render={<Dialog.Action />}>
      <HugeiconsIcon icon={ArrowLeft01Icon} className="text-muted" />
      {children}
    </Dialog.Close>
  );
}
