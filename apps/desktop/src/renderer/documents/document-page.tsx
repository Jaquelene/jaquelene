import { useState } from "react";
import type { Provenance } from "#bridge/files.ts";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { DocumentWorkspace } from "#renderer/documents/document-workspace.tsx";
import type { OpenDocument } from "#renderer/documents/documents.ts";
import { ProvenanceCard } from "#renderer/files/file-provenance.tsx";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";
import { ScenarioUses } from "#renderer/scenarios/scenario-uses.tsx";

interface Props {
  loadedDocument: OpenDocument;
  provenance: Provenance | null;
}

export function DocumentPage({ loadedDocument, provenance }: Props) {
  const [openDocument] = useState(loadedDocument);
  const keepsFocus = useKeepsFocus();
  const { id, name } = openDocument.get();

  return (
    <DocumentWorkspace
      openDocument={openDocument}
      autoFocus={name === "" && !keepsFocus ? "name" : undefined}
      scrollId={pageScrollId}
      details={
        <>
          <ScenarioUses documentId={id} />
          {provenance && <ProvenanceCard provenance={provenance} />}
        </>
      }
    />
  );
}
