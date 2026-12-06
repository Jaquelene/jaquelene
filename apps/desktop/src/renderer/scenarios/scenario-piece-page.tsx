import { toasts } from "@jaquelene/ui/toast";
import { useState } from "react";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { DocumentWorkspace } from "#renderer/documents/document-workspace.tsx";
import { copyDocument, createDraftDocument } from "#renderer/documents/documents.ts";
import { useLoadedDocument } from "#renderer/documents/use-loaded-document.ts";
import { moveFiles } from "#renderer/files/files.ts";
import { ensureFolder } from "#renderer/files/folders.ts";
import { ScenarioUses } from "#renderer/scenarios/scenario-uses.tsx";
import { type ScenarioPiece, updateScenario } from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

interface PieceDocumentProps {
  documentId: string;
  isNew: boolean;
  onCopy: () => void;
}

function PieceDocument({ documentId, isNew, onCopy }: PieceDocumentProps) {
  const openDocument = useLoadedDocument(documentId);
  const scenarioId = useOpenScenario().get().id;
  return (
    openDocument && (
      <DocumentWorkspace
        openDocument={openDocument}
        autoFocus={isNew ? "name" : undefined}
        scrollId={pageScrollId}
        details={<ScenarioUses documentId={documentId} scenarioId={scenarioId} onCopy={onCopy} />}
      />
    )
  );
}

export function ScenarioPiecePage({ piece }: { piece: ScenarioPiece }) {
  const openScenario = useOpenScenario();
  const assignedId = useStore(openScenario)[piece.key];
  const [draftId, setDraftId] = useState<string>();
  const documentId = assignedId ?? draftId;

  function assign(id: string) {
    updateScenario(openScenario, { [piece.key]: id });
  }

  function scenarioFolder() {
    return ensureFolder(getScenarioTitle(openScenario.get()), null);
  }

  if (!documentId) {
    setDraftId(
      createDraftDocument(null, ({ id }) => {
        scenarioFolder()
          .then((folderId) => moveFiles([id], folderId))
          .catch(() =>
            toasts.add({ title: "Couldn’t file the document in the scenario’s folder" }),
          );
        assign(id);
        setDraftId(undefined);
      }),
    );
  }

  function copy(id: string) {
    scenarioFolder()
      .then((folderId) => copyDocument(id, folderId))
      .then(assign, () => toasts.add({ title: "Couldn’t copy the document" }));
  }

  return (
    documentId && (
      <PieceDocument
        key={documentId}
        documentId={documentId}
        isNew={documentId === draftId}
        onCopy={() => copy(documentId)}
      />
    )
  );
}
