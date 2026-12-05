import { useState } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { DocumentWorkspace } from "#renderer/documents/document-workspace.tsx";
import { createDraftDocument } from "#renderer/documents/documents.ts";
import { useLoadedDocument } from "#renderer/documents/use-loaded-document.ts";
import { type ScenarioPiece, updateScenario } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

function PieceDocument({ documentId, isNew }: { documentId: string; isNew: boolean }) {
  const openDocument = useLoadedDocument(documentId);
  return (
    openDocument && (
      <DocumentWorkspace
        openDocument={openDocument}
        autoFocus={isNew ? "name" : undefined}
        scrollId={pageScrollId}
      />
    )
  );
}

export function ScenarioPiecePage({ piece }: { piece: ScenarioPiece }) {
  const openScenario = useOpenScenario();
  const assignedId = useStore(openScenario)[piece.key];
  const [draftId, setDraftId] = useState<string>();
  const documentId = assignedId ?? draftId;

  if (!documentId) {
    setDraftId(
      createDraftDocument((id) => {
        updateScenario(openScenario, { [piece.key]: id });
        setDraftId(undefined);
      }),
    );
  }

  return (
    documentId && (
      <PieceDocument key={documentId} documentId={documentId} isNew={documentId === draftId} />
    )
  );
}
