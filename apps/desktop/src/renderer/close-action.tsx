import { Dialog } from "@jaquelene/ui/dialog";
import { BackIcon } from "#renderer/back-icon.tsx";

export function CloseAction({ children = "Cancel" }: { children?: string }) {
  return (
    <Dialog.Close render={<Dialog.Action />}>
      <BackIcon />
      {children}
    </Dialog.Close>
  );
}
