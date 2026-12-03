import { Schema } from "effect";
import { getDocumentName } from "#bridge/documents.ts";
import { shareDocument } from "#renderer/agent/shared-context.ts";
import { DocumentDetails } from "#renderer/documents/document-details.tsx";
import { DocumentEditor } from "#renderer/documents/document-editor.tsx";
import { documents, librarySource, type OpenDocument } from "#renderer/documents/documents.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { SidePanelLayout } from "#renderer/side-panel/side-panel-layout.tsx";
import { useStore } from "#renderer/store.ts";

const openPreference = createPreference("document.panel", Schema.Boolean, true);

interface Props {
  openDocument: OpenDocument;
  autoFocus?: "name" | "text" | undefined;
  scrollId?: string;
}

export function DocumentWorkspace({ openDocument, autoFocus, scrollId }: Props) {
  const { id } = openDocument.get();
  const saved = useStore(documents)?.find((summary) => summary.id === id);
  const shared =
    openDocument.source === librarySource && saved
      ? shareDocument(id, getDocumentName(saved))
      : undefined;

  return (
    <SidePanelLayout
      label="Document details"
      openPreference={openPreference}
      contentWidth="w-document-page"
      details={<DocumentDetails openDocument={openDocument} />}
      shared={shared}
    >
      {(inset) => (
        <div className={`h-full ${inset}`}>
          <DocumentEditor openDocument={openDocument} autoFocus={autoFocus} scrollId={scrollId} />
        </div>
      )}
    </SidePanelLayout>
  );
}
