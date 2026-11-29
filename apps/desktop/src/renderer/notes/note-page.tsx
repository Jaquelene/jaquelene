import { MarkdownEditor, type MarkdownEditorHandle } from "@jaquelene/markdown/editor";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type KeyboardEvent, useRef, useState } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { NoteOptions } from "#renderer/notes/note-options.tsx";
import { defaultNoteName, type OpenNote } from "#renderer/notes/notes.ts";
import { SaveError } from "#renderer/save-error.tsx";
import { useStore } from "#renderer/store.ts";

export function NotePage({ loadedNote }: { loadedNote: OpenNote }) {
  const [openNote] = useState(loadedNote);
  const { id, name, text } = useStore(openNote);
  const editor = useRef<MarkdownEditorHandle>(null);

  function handleNameKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.key !== "Enter") return;
    event.preventDefault();
    editor.current?.focus();
  }

  return (
    <div className="flex h-full flex-col">
      <SaveError autosave={openNote} />
      <ScrollArea
        className="flex-1"
        contentClassName="note flex min-h-full flex-col"
        data-scroll-restoration-id={pageScrollId}
      >
        <header className="note-header flex items-center gap-2">
          <input
            autoFocus={name === ""}
            aria-label="Name"
            className="min-w-0 flex-1 bg-transparent font-medium outline-none placeholder:text-muted"
            placeholder={defaultNoteName}
            value={name}
            onChange={(event) =>
              openNote.set({ ...openNote.get(), name: event.currentTarget.value })
            }
            onKeyDown={handleNameKeyDown}
          />
          <NoteOptions noteId={id} />
        </header>
        <MarkdownEditor
          ref={editor}
          className="flex-1"
          label="Text"
          placeholder="Start writing…"
          defaultValue={text}
          onChange={(newText) => openNote.set({ ...openNote.get(), text: newText })}
        />
      </ScrollArea>
    </div>
  );
}
