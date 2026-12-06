import { Dialog } from "@jaquelene/ui/dialog";
import { Menu } from "@jaquelene/ui/menu";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { DocumentOptions } from "#renderer/documents/document-options.tsx";
import { documents } from "#renderer/documents/documents.ts";
import { folderLink } from "#renderer/files/folders.ts";
import { OptionsMenu } from "#renderer/options-menu.tsx";
import {
  type ScenarioPiece,
  scenarioPieces,
  scenarios,
  updateScenario,
} from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { useStore } from "#renderer/store.ts";

export function PieceOptions({ piece }: { piece: ScenarioPiece }) {
  const navigate = useNavigate();
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const allDocuments = useStore(documents) ?? [];
  const others = (useStore(scenarios) ?? []).filter(({ id }) => id !== scenario.id);
  const [isChoosing, setIsChoosing] = useState(false);
  const assignedId = scenario[piece.key];
  const chosenIds = scenarioPieces.map(({ key }) => scenario[key]);

  function openInFiles(documentId: string) {
    const folderId = allDocuments.find(({ id }) => id === documentId)?.folderId ?? null;
    return { ...folderLink(folderId), search: { file: documentId } };
  }

  function assign(id: string | null) {
    updateScenario(openScenario, { [piece.key]: id });
  }

  if (allDocuments.length === 0 && !assignedId) return null;

  return (
    <>
      <OptionsMenu label={`Options for ${piece.label}`}>
        {allDocuments.length > 0 && (
          <Menu.Item onClick={() => setIsChoosing(true)}>
            {assignedId ? "Use a different document…" : "Use an existing document…"}
          </Menu.Item>
        )}
        {assignedId && (
          <>
            <Menu.Item onClick={() => void navigate(openInFiles(assignedId))}>
              Open in Files
            </Menu.Item>
            <Menu.Item onClick={() => assign(null)}>Remove from scenario</Menu.Item>
          </>
        )}
      </OptionsMenu>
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
