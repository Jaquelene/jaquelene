import { Menu } from "@jaquelene/ui/menu";
import { useNavigate } from "@tanstack/react-router";
import { documents } from "#renderer/documents/documents.ts";
import { filePicker } from "#renderer/files/file-picker.tsx";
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

function idsOf(ids: readonly (string | null)[]) {
  return new Set(ids.filter((id) => id !== null));
}

export function PieceOptions({ piece }: { piece: ScenarioPiece }) {
  const navigate = useNavigate();
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const allDocuments = useStore(documents) ?? [];
  const others = (useStore(scenarios) ?? []).filter(({ id }) => id !== scenario.id);
  const assignedId = scenario[piece.key];
  const name = piece.label.toLowerCase();

  function openInFiles(documentId: string) {
    const folderId = allDocuments.find(({ id }) => id === documentId)?.folderId ?? null;
    return { ...folderLink(folderId), search: { file: documentId } };
  }

  function assign(id: string | null) {
    updateScenario(openScenario, { [piece.key]: id });
  }

  function choose() {
    filePicker.openWithPayload({
      kind: "document",
      title: `Choose the ${name}`,
      action: `Use as ${name}`,
      hiddenIds: idsOf(scenarioPieces.map(({ key }) => scenario[key])),
      usedIds: idsOf(others.map((other) => other[piece.key])),
      onPick: ({ id }) => assign(id),
    });
  }

  if (allDocuments.length === 0 && !assignedId) return null;

  return (
    <OptionsMenu label={`Options for ${piece.label}`}>
      {allDocuments.length > 0 && (
        <Menu.Item onClick={choose}>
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
  );
}
