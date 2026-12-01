import ArrowLeft02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft02Icon";
import BookOpen01Icon from "@hugeicons-pro/core-stroke-rounded/BookOpen01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { getNoteName } from "#bridge/notes.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { deleteNotesPrompt } from "#renderer/notes/delete-notes-dialog.tsx";
import { closeNoteDialog, noteDialog, openNoteDialog } from "#renderer/notes/note-dialog-state.ts";
import { NoteDetails } from "#renderer/notes/note-details.tsx";
import { NoteEditor } from "#renderer/notes/note-editor.tsx";
import { notes, type OpenNote } from "#renderer/notes/notes.ts";
import { SidePanelPopover } from "#renderer/side-panel/side-panel-popover.tsx";
import { useStore } from "#renderer/store.ts";

export function NoteDialog() {
  const router = useRouter();
  const { isOpen, trail, finalFocus } = useStore(noteDialog);
  const openNote = trail.at(-1);

  useEffect(() => router.subscribe("onBeforeNavigate", closeNoteDialog), [router]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeNoteDialog()}>
      {openNote && (
        <NoteDialogContent
          openNote={openNote}
          previousId={trail.at(-2)?.get().id}
          finalFocus={finalFocus}
        />
      )}
    </Dialog.Root>
  );
}

interface ContentProps {
  openNote: OpenNote;
  previousId: string | undefined;
  finalFocus: FinalFocus;
}

function NoteDialogContent({ openNote, previousId, finalFocus }: ContentProps) {
  const navigate = useNavigate();
  const note = useStore(openNote);
  const name = getNoteName(note);
  const isCreated = useStore(notes)?.some(({ id }) => id === note.id);

  return (
    <Dialog.Content
      aria-label={name}
      initialFocus={false}
      finalFocus={finalFocus}
      className="grid h-180 max-h-full w-190 grid-rows-[auto_minmax(0,1fr)]"
    >
      <header className="flex h-12 items-center gap-1 px-3">
        {previousId !== undefined && (
          <TooltipButton label="Back" onClick={() => void openNoteDialog(previousId)}>
            <HugeiconsIcon icon={ArrowLeft02Icon} />
          </TooltipButton>
        )}
        <div className="mr-auto min-w-0 pl-1 font-medium">
          {isCreated ? (
            <ItemTitle id={note.id} name={name} deletePrompt={deleteNotesPrompt} />
          ) : (
            <span className="block truncate">{name}</span>
          )}
        </div>
        <SidePanelPopover label="Note details">
          <NoteDetails openNote={openNote} />
        </SidePanelPopover>
        {isCreated && (
          <TooltipButton
            label="Open in Library"
            onClick={() =>
              void navigate({ to: "/library/notes/$noteId", params: { noteId: note.id } })
            }
          >
            <HugeiconsIcon icon={BookOpen01Icon} />
          </TooltipButton>
        )}
        <TooltipButton label="Close" onClick={closeNoteDialog}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </header>
      <NoteEditor
        key={note.id}
        openNote={openNote}
        autoFocus={note.name === "" ? "name" : "text"}
      />
    </Dialog.Content>
  );
}
