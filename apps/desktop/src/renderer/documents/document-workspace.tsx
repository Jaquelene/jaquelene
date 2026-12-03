import { Schema } from "effect";
import { shareDocument } from "#renderer/agent/shared-context.ts";
import { DocumentDetails } from "#renderer/documents/document-details.tsx";
import { DocumentEditor } from "#renderer/documents/document-editor.tsx";
import type { OpenDocument } from "#renderer/documents/documents.ts";
import { useLibraryName } from "#renderer/documents/use-library-name.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { SidePanelLayout } from "#renderer/side-panel/side-panel-layout.tsx";

const openPreference = createPreference("document.panel", Schema.Boolean, true);

interface Props {
  openDocument: OpenDocument;
  autoFocus?: "name" | "text" | undefined;
  scrollId?: string;
}

export function DocumentWorkspace({ openDocument, autoFocus, scrollId }: Props) {
  const libraryName = useLibraryName(openDocument);
  const shared =
    libraryName === undefined ? undefined : shareDocument(openDocument.get().id, libraryName);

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
