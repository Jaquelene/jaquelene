import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import type { NoteSummary } from "#bridge/notes.ts";
import { deleteNote, getNoteName } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";

export const deleteNoteDialog = Dialog.createHandle<NoteSummary>();

export function DeleteNoteDialog() {
  const navigate = useNavigate();
  const openNoteId = useOpenNoteId();
  const cancel = useRef<HTMLButtonElement>(null);

  async function confirm(noteId: string) {
    try {
      await deleteNote(noteId);
      if (noteId === openNoteId) await navigate({ to: "/library", replace: true });
    } catch {
      toasts.add({ title: "Couldn’t delete the note" });
    }
  }

  return (
    <Dialog.Root handle={deleteNoteDialog}>
      {({ payload: note }) =>
        note && (
          <Dialog.Content initialFocus={cancel}>
            <Dialog.Title className="py-4 wrap-anywhere">
              Delete “{getNoteName(note)}” permanently?
            </Dialog.Title>
            <Dialog.Actions>
              <Dialog.Close
                render={<Dialog.Action className="text-danger" />}
                onClick={() => confirm(note.id)}
              >
                <HugeiconsIcon icon={Delete02Icon} />
                Delete
              </Dialog.Close>
              <Dialog.Close ref={cancel} render={<Dialog.Action />}>
                <HugeiconsIcon icon={ArrowLeft01Icon} />
                Cancel
              </Dialog.Close>
            </Dialog.Actions>
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}
