import { useState } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";
import { NoteEditor } from "#renderer/notes/note-editor.tsx";
import type { OpenNote } from "#renderer/notes/notes.ts";

export function NotePage({ loadedNote }: { loadedNote: OpenNote }) {
  const [openNote] = useState(loadedNote);
  const keepsFocus = useKeepsFocus();
  const isUnnamed = openNote.get().name === "";

  return (
    <NoteEditor
      openNote={openNote}
      autoFocus={isUnnamed && !keepsFocus ? "name" : undefined}
      scrollId={pageScrollId}
    />
  );
}
