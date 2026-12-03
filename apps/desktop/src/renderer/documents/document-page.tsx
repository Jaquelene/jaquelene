import { Schema } from "effect";
import { useState } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { DocumentDetails } from "#renderer/documents/document-details.tsx";
import { DocumentEditor } from "#renderer/documents/document-editor.tsx";
import type { OpenDocument } from "#renderer/documents/documents.ts";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { SidePanelLayout } from "#renderer/side-panel/side-panel-layout.tsx";

const openPreference = createPreference("document.panel", Schema.Boolean, false);

export function DocumentPage({ loadedDocument }: { loadedDocument: OpenDocument }) {
  const [openDocument] = useState(loadedDocument);
  const keepsFocus = useKeepsFocus();
  const isUnnamed = openDocument.get().name === "";

  return (
    <SidePanelLayout
      label="Document details"
      openPreference={openPreference}
      contentWidth="w-document-page"
      details={<DocumentDetails openDocument={openDocument} />}
    >
      {(inset) => (
        <div className={`h-full ${inset}`}>
          <DocumentEditor
            openDocument={openDocument}
            autoFocus={isUnnamed && !keepsFocus ? "name" : undefined}
            scrollId={pageScrollId}
          />
        </div>
      )}
    </SidePanelLayout>
  );
}
