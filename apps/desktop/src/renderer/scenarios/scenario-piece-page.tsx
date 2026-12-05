import { Dialog } from "@jaquelene/ui/dialog";
import { Menu } from "@jaquelene/ui/menu";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { DocumentOptions } from "#renderer/documents/document-options.tsx";
import { DocumentWorkspace } from "#renderer/documents/document-workspace.tsx";
import { createDraftDocument, documentLink, documents } from "#renderer/documents/documents.ts";
import { useLoadedDocument } from "#renderer/documents/use-loaded-document.ts";
import { OptionsMenu } from "#renderer/options-menu.tsx";
import {
  type ScenarioPiece,
  scenarioPieces,
  scenarios,
  updateScenario,
} from "#renderer/scenarios/scenarios.ts";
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
  const navigate = useNavigate();
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const allDocuments = useStore(documents) ?? [];
  const others = (useStore(scenarios) ?? []).filter(({ id }) => id !== scenario.id);
  const [isChoosing, setIsChoosing] = useState(false);
  const assignedId = scenario[piece.key];
  const [draftId, setDraftId] = useState<string>();
  const documentId = assignedId ?? draftId;
  if (!documentId) setDraftId(createDraftDocument(assign));
  const chosenIds = scenarioPieces.map(({ key }) => scenario[key]);

  function assign(id: string | null) {
    updateScenario(openScenario, { [piece.key]: id });
  }

  function remove() {
    assign(null);
    setDraftId(undefined);
  }

  return (
    <>
      {documentId && (
        <PieceDocument key={documentId} documentId={documentId} isNew={documentId === draftId} />
      )}
      <HeaderActions>
        <OptionsMenu label={`${piece.label} options`} align="end">
          {allDocuments.length > 0 && (
            <Menu.Item onClick={() => setIsChoosing(true)}>
              {assignedId ? "Use a different document…" : "Use an existing document…"}
            </Menu.Item>
          )}
          {assignedId && (
            <>
              <Menu.Item onClick={() => void navigate(documentLink(assignedId))}>
                Open in Documents
              </Menu.Item>
              <Menu.Item onClick={remove}>Remove from scenario</Menu.Item>
            </>
          )}
        </OptionsMenu>
      </HeaderActions>
      <Dialog.Root open={isChoosing} onOpenChange={setIsChoosing}>
        <Dialog.Content aria-label={`Choose the ${piece.label.toLowerCase()}`} className="w-160">
          <DocumentOptions
            documents={allDocuments.filter(({ id }) => !chosenIds.includes(id))}
            usedIds={new Set(others.map((other) => other[piece.key]))}
            onSelect={(id) => {
              setIsChoosing(false);
              assign(id);
            }}
          />
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
