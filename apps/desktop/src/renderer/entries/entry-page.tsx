import { Schema } from "effect";
import { useState } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";
import { EntryDetails } from "#renderer/entries/entry-details.tsx";
import { EntryEditor } from "#renderer/entries/entry-editor.tsx";
import type { OpenEntry } from "#renderer/entries/entries.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { SidePanelLayout } from "#renderer/side-panel/side-panel-layout.tsx";

const openPreference = createPreference("entry.panel", Schema.Boolean, false);

export function EntryPage({ loadedEntry }: { loadedEntry: OpenEntry }) {
  const [openEntry] = useState(loadedEntry);
  const keepsFocus = useKeepsFocus();
  const isUnnamed = openEntry.get().name === "";

  return (
    <SidePanelLayout
      label="Entry details"
      openPreference={openPreference}
      contentWidth="w-entry-page"
      details={<EntryDetails openEntry={openEntry} />}
    >
      {(inset) => (
        <div className={`h-full ${inset}`}>
          <EntryEditor
            openEntry={openEntry}
            autoFocus={isUnnamed && !keepsFocus ? "name" : undefined}
            scrollId={pageScrollId}
          />
        </div>
      )}
    </SidePanelLayout>
  );
}
