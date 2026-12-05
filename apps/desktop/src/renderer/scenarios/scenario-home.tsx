import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Link01Icon from "@hugeicons-pro/core-stroke-rounded/Link01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Item } from "@jaquelene/ui/item";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Link } from "@tanstack/react-router";
import { createDocumentLinkReplacer, getDocumentName } from "#bridge/documents.ts";
import { scenarioDescriptionMaxLength, scenarioTitleMaxLength } from "#bridge/scenario-fields.ts";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { documents, type OpenDocument } from "#renderer/documents/documents.ts";
import { useLoadedDocument } from "#renderer/documents/use-loaded-document.ts";
import { EditableArtwork } from "#renderer/scenarios/editable-artwork.tsx";
import { PlayButton } from "#renderer/scenarios/play-button.tsx";
import {
  isSharedPiece,
  type ScenarioPiece,
  scenarioPieceLink,
  scenarioPieces,
  scenarios,
  updateScenario,
} from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { ScenarioTileCaption } from "#renderer/shelf/scenario-tile.tsx";
import { useStore } from "#renderer/store.ts";

function PieceSummary({ openDocument }: { openDocument: OpenDocument }) {
  const { name, text } = useStore(openDocument);
  const replaceLinks = createDocumentLinkReplacer(useStore(documents) ?? []);
  const excerpt = replaceLinks(text)
    .replace(/[#*_>`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return (
    <span className="truncate text-muted">
      <span className="text-foreground">{getDocumentName({ name })}</span>
      {excerpt && ` · ${excerpt}`}
    </span>
  );
}

function WrittenPiece({ documentId }: { documentId: string }) {
  const openDocument = useLoadedDocument(documentId);
  return openDocument && <PieceSummary openDocument={openDocument} />;
}

interface PieceRowProps {
  scenarioId: string;
  piece: ScenarioPiece;
  documentId: string | null;
  isShared: boolean;
}

function PieceRow({ scenarioId, piece, documentId, isShared }: PieceRowProps) {
  return (
    <Item.Root
      render={<Link {...scenarioPieceLink(scenarioId, piece)} />}
      className="interactive -mx-4 px-4 first:rounded-t-xl last:rounded-b-xl"
    >
      <span className="flex min-w-0 flex-1 items-start gap-3">
        <HugeiconsIcon icon={piece.icon} className="mt-px size-4.5 shrink-0 text-muted" />
        <Item.Content>
          <span>{piece.label}</span>
          {documentId ? (
            <WrittenPiece documentId={documentId} />
          ) : (
            <span className="truncate text-muted">{piece.description}</span>
          )}
        </Item.Content>
      </span>
      <Item.Control className="text-muted [&_svg]:size-4">
        {isShared && (
          <>
            <HugeiconsIcon icon={Link01Icon} />
            <span className="sr-only">Shared</span>
          </>
        )}
        <HugeiconsIcon icon={ArrowRight01Icon} />
      </Item.Control>
    </Item.Root>
  );
}

function GhostTile() {
  return (
    <div aria-hidden className="grid content-start gap-2">
      <div className="aspect-video rounded-xl bg-fill" />
      <div className="h-2.5 w-3/5 rounded-full bg-fill" />
      <div className="h-2.5 w-4/5 rounded-full bg-fill" />
    </div>
  );
}

function ShelfPreview() {
  const scenario = useStore(useOpenScenario());

  return (
    <Item.Section>
      <Item.SectionTitle>On the shelf</Item.SectionTitle>
      <div className="grid grid-cols-3 gap-4 rounded-xl bg-sunken p-4">
        <GhostTile />
        <div className="grid content-start gap-2">
          <EditableArtwork slot="coverId" label="Cover" className="aspect-video rounded-xl" />
          <ScenarioTileCaption scenario={scenario} />
        </div>
        <GhostTile />
      </div>
    </Item.Section>
  );
}

export function ScenarioHome() {
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);
  const saved = useStore(scenarios) ?? [];

  return (
    <ScrollArea
      className="h-full"
      contentClassName="@container pb-16"
      data-scroll-restoration-id={pageScrollId}
    >
      <EditableArtwork slot="bannerId" label="Banner" className="h-48 w-full" />
      <div className="mx-auto grid max-w-4xl gap-3 px-10">
        <div className="flex items-start justify-between">
          <EditableArtwork
            slot="iconId"
            label="Icon"
            compact
            className="-mt-10 size-20 rounded-3xl ring-4 ring-surface"
          />
          <PlayButton />
        </div>
        <input
          autoFocus={scenario.title === ""}
          aria-label="Title"
          maxLength={scenarioTitleMaxLength}
          className="bg-transparent text-[1.75rem] leading-tight outline-none"
          placeholder="Name your scenario"
          value={scenario.title}
          onChange={(event) => updateScenario(openScenario, { title: event.currentTarget.value })}
        />
        <textarea
          aria-label="Description"
          maxLength={scenarioDescriptionMaxLength}
          className="field-sizing-content resize-none bg-transparent text-base/6 text-muted outline-none"
          placeholder="What’s it about?"
          value={scenario.description}
          onChange={(event) =>
            updateScenario(openScenario, { description: event.currentTarget.value })
          }
        />
      </div>
      <Item.Sections className="mx-auto mt-10 max-w-4xl px-10">
        <Item.Section>
          <Item.SectionTitle>Story</Item.SectionTitle>
          <Item.Group>
            {scenarioPieces.map((piece) => (
              <PieceRow
                key={piece.slug}
                scenarioId={scenario.id}
                piece={piece}
                documentId={scenario[piece.key]}
                isShared={isSharedPiece(saved, scenario, piece)}
              />
            ))}
          </Item.Group>
        </Item.Section>
        <ShelfPreview />
      </Item.Sections>
    </ScrollArea>
  );
}
