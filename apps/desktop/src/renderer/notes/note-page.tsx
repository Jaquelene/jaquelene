import { Schema } from "effect";
import { useState } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";
import { NoteDetails } from "#renderer/notes/note-details.tsx";
import { NoteEditor } from "#renderer/notes/note-editor.tsx";
import type { OpenNote } from "#renderer/notes/notes.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { SidePanelLayout } from "#renderer/side-panel/side-panel-layout.tsx";

const openPreference = createPreference("note.panel", Schema.Boolean, false);

export function NotePage({ loadedNote }: { loadedNote: OpenNote }) {
  const [openNote] = useState(loadedNote);
  const keepsFocus = useKeepsFocus();
  const isUnnamed = openNote.get().name === "";

  return (
    <SidePanelLayout
      label="Note details"
      openPreference={openPreference}
      contentWidth="w-note-page"
      details={<NoteDetails openNote={openNote} />}
    >
      {(inset) => (
        <div className={`h-full ${inset}`}>
          <NoteEditor
            openNote={openNote}
            autoFocus={isUnnamed && !keepsFocus ? "name" : undefined}
            scrollId={pageScrollId}
          />
        </div>
      )}
    </SidePanelLayout>
  );
}
