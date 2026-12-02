import { MarkdownEditor, type MarkdownEditorHandle } from "@jaquelene/markdown/editor";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type KeyboardEvent, useRef } from "react";
import { defaultNoteName } from "#bridge/notes.ts";
import { noteLinkOpener, slashOpener } from "#renderer/editor/openers.ts";
import { SlashMenu } from "#renderer/editor/slash-menu.tsx";
import { EditingNoteId } from "#renderer/notes/editing-note-id.ts";
import { renderNoteChip, useFollowNoteLink } from "#renderer/notes/note-link.tsx";
import { NoteLinkMenu } from "#renderer/notes/note-link-menu.tsx";
import type { OpenNote } from "#renderer/notes/notes.ts";
import { SaveError } from "#renderer/save-error.tsx";
import { useStore } from "#renderer/store.ts";

const triggerMenus = { [noteLinkOpener]: NoteLinkMenu, [slashOpener]: SlashMenu };

interface Props {
  openNote: OpenNote;
  autoFocus?: "name" | "text" | undefined;
  scrollId?: string;
}

export function NoteEditor({ openNote, autoFocus, scrollId }: Props) {
  const { id, name, text } = useStore(openNote);
  const editor = useRef<MarkdownEditorHandle>(null);
  const followNoteLink = useFollowNoteLink();

  function handleNameKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.key !== "Enter") return;
    event.preventDefault();
    editor.current?.focus();
  }

  return (
    <EditingNoteId value={id}>
      <div className="flex h-full flex-col">
        <SaveError autosave={openNote} />
        <ScrollArea
          className="note-viewport flex-1"
          contentClassName="note flex min-h-full flex-col"
          data-scroll-restoration-id={scrollId}
        >
          <input
            autoFocus={autoFocus === "name"}
            aria-label="Name"
            className="note-name bg-transparent font-medium outline-none placeholder:text-muted"
            placeholder={defaultNoteName}
            value={name}
            onChange={(event) =>
              openNote.set({ ...openNote.get(), name: event.currentTarget.value })
            }
            onKeyDown={handleNameKeyDown}
          />
          <MarkdownEditor
            ref={editor}
            autoFocus={autoFocus === "text"}
            className="flex-1"
            label="Text"
            variant="document"
            placeholder={`Start writing, type ${noteLinkOpener} to link a note or ${slashOpener} for commands…`}
            triggerMenus={triggerMenus}
            renderLink={renderNoteChip}
            onFollowLink={followNoteLink}
            defaultValue={text}
            onChange={(newText) => openNote.set({ ...openNote.get(), text: newText })}
          />
        </ScrollArea>
      </div>
    </EditingNoteId>
  );
}
