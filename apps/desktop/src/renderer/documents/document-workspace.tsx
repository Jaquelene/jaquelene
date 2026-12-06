import { Schema } from "effect";
import { type ReactNode, useMemo } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import { DocumentDetails } from "#renderer/documents/document-details.tsx";
import { DocumentEditor } from "#renderer/documents/document-editor.tsx";
import type { OpenDocument } from "#renderer/documents/documents.ts";
import { entryIcons } from "#renderer/files/entry-look.tsx";
import { createPreference } from "#renderer/preferences/preference.ts";
import { SidePanelLayout } from "#renderer/side-panel/side-panel-layout.tsx";
import { useStoreSelection } from "#renderer/store.ts";

const openPreference = createPreference("document.panel", Schema.Boolean, true);

interface Props {
  openDocument: OpenDocument;
  autoFocus?: "name" | "text" | undefined;
  scrollId?: string;
  details?: ReactNode;
}

export function DocumentWorkspace({ openDocument, autoFocus, scrollId, details }: Props) {
  const name = useStoreSelection(openDocument, getDocumentName);
  const attachment = useMemo(
    () => ({
      target: { _tag: "File", id: openDocument.get().id } as const,
      name,
      icon: entryIcons.document,
      persist: openDocument.persist,
    }),
    [openDocument, name],
  );

  return (
    <SidePanelLayout
      label="Document details"
      openPreference={openPreference}
      contentWidth="w-document-page"
      details={
        <>
          {details}
          <DocumentDetails openDocument={openDocument} />
        </>
      }
      attachment={attachment}
    >
      {(inset) => (
        <div className={`h-full ${inset}`}>
          <DocumentEditor openDocument={openDocument} autoFocus={autoFocus} scrollId={scrollId} />
        </div>
      )}
    </SidePanelLayout>
  );
}
