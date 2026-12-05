import { useEffect, useState } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { DocumentWorkspace } from "#renderer/documents/document-workspace.tsx";
import type { OpenDocument } from "#renderer/documents/documents.ts";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";
import { ScenarioUses } from "#renderer/scenarios/scenario-uses.tsx";
import { rememberVisit } from "#renderer/visits.ts";

export function DocumentPage({ loadedDocument }: { loadedDocument: OpenDocument }) {
  const [openDocument] = useState(loadedDocument);
  const keepsFocus = useKeepsFocus();
  const { id, name } = openDocument.get();

  useEffect(() => rememberVisit(id), [id]);

  return (
    <DocumentWorkspace
      openDocument={openDocument}
      autoFocus={name === "" && !keepsFocus ? "name" : undefined}
      scrollId={pageScrollId}
      uses={<ScenarioUses documentId={id} />}
    />
  );
}
