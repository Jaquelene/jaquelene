import { MarkdownEditor } from "@jaquelene/markdown/editor";
import { useState } from "react";
import { Page } from "#renderer/app-shell/page.tsx";
import { NoteOptions } from "#renderer/notes/note-options.tsx";
import { type OpenNote, defaultNoteName } from "#renderer/notes/notes.ts";
import { SaveError } from "#renderer/save-error.tsx";
import { useStore } from "#renderer/store.ts";

export function NotePage({ loadedNote }: { loadedNote: OpenNote }) {
  const [openNote] = useState(loadedNote);
  const { id, name, text } = useStore(openNote);

  return (
    <Page>
      <div className="grid gap-4">
        <div className="flex items-center gap-2">
          <input
            autoFocus={name === ""}
            aria-label="Name"
            className="min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:text-muted"
            placeholder={defaultNoteName}
            value={name}
            onChange={(event) =>
              openNote.set({ ...openNote.get(), name: event.currentTarget.value })
            }
          />
          <NoteOptions noteId={id} />
        </div>
        <SaveError autosave={openNote} />
        <MarkdownEditor
          className="min-h-[50dvh] text-base"
          label="Text"
          placeholder="Start writing…"
          defaultValue={text}
          onChange={(newText) => openNote.set({ ...openNote.get(), text: newText })}
        />
      </div>
    </Page>
  );
}
