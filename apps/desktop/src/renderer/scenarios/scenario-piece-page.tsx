import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Menu } from "@jaquelene/ui/menu";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { getScenarioTitle, type Scenario } from "#bridge/scenarios.ts";
import { HeaderActions } from "#renderer/app-shell/header-actions.tsx";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { DocumentOptions } from "#renderer/documents/document-options.tsx";
import { DocumentWorkspace } from "#renderer/documents/document-workspace.tsx";
import { createDraftDocument, documentLink, documents } from "#renderer/documents/documents.ts";
import { useLoadedDocument } from "#renderer/documents/use-loaded-document.ts";
import { OptionsMenu } from "#renderer/options-menu.tsx";
import { ScenarioArt } from "#renderer/scenarios/scenario-art.tsx";
import {
  scenarioLink,
  type ScenarioPiece,
  scenarioPieces,
  scenarios,
  updateScenario,
} from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

function PieceBanner({ scenario, piece }: { scenario: Scenario; piece: ScenarioPiece }) {
  return (
    <div className="relative h-16 shrink-0 overflow-hidden">
      <ScenarioArt owner={scenario} slot="bannerId" size="fill" />
      <div className="absolute inset-0 bg-linear-to-b from-black/5 to-black/45" />
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 px-4 pb-2.5 text-white">
        <div className="relative size-6 shrink-0 overflow-hidden rounded-md">
          <ScenarioArt owner={scenario} slot="iconId" size="fill" />
        </div>
        <Link
          {...scenarioLink(scenario.id)}
          className="truncate opacity-85 hover:underline hover:opacity-100"
        >
          {getScenarioTitle(scenario)}
        </Link>
        <span className="opacity-50">/</span>
        <span className="shrink-0">{piece.label}</span>
      </div>
    </div>
  );
}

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
  const [draftId, setDraftId] = useState<string>();
  const [isChoosing, setIsChoosing] = useState(false);
  const assignedId = scenario[piece.key];
  const documentId = assignedId ?? draftId;
  const chosenIds = scenarioPieces.map(({ key }) => scenario[key]);

  function assign(id: string | null) {
    setDraftId(undefined);
    updateScenario(openScenario, { [piece.key]: id });
  }

  function startWriting() {
    setDraftId(createDraftDocument((id) => updateScenario(openScenario, { [piece.key]: id })));
  }

  return (
    <div className="flex h-full flex-col">
      <PieceBanner scenario={scenario} piece={piece} />
      <div className="min-h-0 flex-1">
        {documentId ? (
          <PieceDocument key={documentId} documentId={documentId} isNew={documentId === draftId} />
        ) : (
          <div className="grid h-full place-content-center justify-items-center gap-2 p-6 text-center">
            <h2 className="font-serif text-[1.5rem]">{piece.label}</h2>
            <p className="max-w-80 text-muted">{piece.description}</p>
            <div className="mt-3 flex gap-2">
              <Button variant="accent" autoFocus onClick={startWriting}>
                Start writing
              </Button>
              {allDocuments.length > 0 && (
                <Button onClick={() => setIsChoosing(true)}>Use an existing document…</Button>
              )}
            </div>
          </div>
        )}
      </div>
      {assignedId && (
        <HeaderActions>
          <OptionsMenu label={`${piece.label} options`} align="end">
            <Menu.Item onClick={() => setIsChoosing(true)}>Use a different document…</Menu.Item>
            <Menu.Item onClick={() => void navigate(documentLink(assignedId))}>
              Open in Documents
            </Menu.Item>
            <Menu.Item onClick={() => assign(null)}>Remove from scenario</Menu.Item>
          </OptionsMenu>
        </HeaderActions>
      )}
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
    </div>
  );
}
