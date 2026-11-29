import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { type RefObject, useRef } from "react";
import { deleteNote } from "#renderer/notes/notes.ts";

interface Props {
  noteId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocus: RefObject<HTMLElement | null>;
}

export function DeleteNoteDialog({ noteId, open, onOpenChange, finalFocus }: Props) {
  const navigate = useNavigate();
  const cancel = useRef<HTMLButtonElement>(null);

  async function confirm() {
    try {
      await deleteNote(noteId);
      await navigate({ to: "/library/notes", replace: true });
    } catch {
      toasts.add({ title: "Couldn’t delete the note" });
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Content initialFocus={cancel} finalFocus={finalFocus}>
        <Dialog.Title>Delete this note permanently?</Dialog.Title>
        <Dialog.Actions>
          <Dialog.Close render={<Dialog.Action className="text-danger" />} onClick={confirm}>
            <HugeiconsIcon icon={Delete02Icon} />
            Delete
          </Dialog.Close>
          <Dialog.Close ref={cancel} render={<Dialog.Action />}>
            <HugeiconsIcon icon={ArrowLeft01Icon} />
            Cancel
          </Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.Root>
  );
}
