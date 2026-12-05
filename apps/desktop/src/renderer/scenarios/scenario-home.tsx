import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Item } from "@jaquelene/ui/item";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Link } from "@tanstack/react-router";
import { createDocumentLinkReplacer, getDocumentName } from "#bridge/documents.ts";
import { getScenarioTitle } from "#bridge/scenarios.ts";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { documents, type OpenDocument } from "#renderer/documents/documents.ts";
import { useLoadedDocument } from "#renderer/documents/use-loaded-document.ts";
import { ArtworkButton } from "#renderer/scenarios/artwork-button.tsx";
import {
  type ScenarioPiece,
  scenarioPieceLink,
  scenarioPieces,
  updateScenario,
} from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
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
}

function PieceRow({ scenarioId, piece, documentId }: PieceRowProps) {
  return (
    <Item.Root render={<Link {...scenarioPieceLink(scenarioId, piece)} />}>
      <span className="flex min-w-0 flex-1 items-center gap-3">
        <HugeiconsIcon icon={piece.icon} className="size-4.5 shrink-0 text-muted" />
        <Item.Content>
          <span>{piece.label}</span>
          {documentId ? (
            <WrittenPiece documentId={documentId} />
          ) : (
            <span className="truncate text-muted">{piece.description}</span>
          )}
        </Item.Content>
      </span>
      <Item.Control>
        <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 text-muted" />
      </Item.Control>
    </Item.Root>
  );
}

export function ScenarioHome() {
  const openScenario = useOpenScenario();
  const scenario = useStore(openScenario);

  return (
    <ScrollArea
      className="h-full"
      contentClassName="@container pb-16"
      data-scroll-restoration-id={pageScrollId}
    >
      <ArtworkButton slot="bannerId" label="Banner" className="h-48" />
      <div className="mx-auto grid max-w-4xl gap-x-10 gap-y-6 px-10 @3xl:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="grid content-start gap-3">
          <ArtworkButton
            slot="iconId"
            label="Icon"
            className="-mt-10 size-20 rounded-3xl ring-4 ring-canvas"
          />
          <input
            autoFocus={scenario.title === ""}
            aria-label="Title"
            className="bg-transparent font-serif text-[2rem] leading-tight outline-none"
            placeholder="Name your scenario"
            value={scenario.title}
            onChange={(event) => updateScenario(openScenario, { title: event.currentTarget.value })}
          />
          <textarea
            aria-label="Description"
            className="field-sizing-content resize-none bg-transparent text-base/6 text-muted outline-none"
            placeholder="What’s it about?"
            value={scenario.description}
            onChange={(event) =>
              updateScenario(openScenario, { description: event.currentTarget.value })
            }
          />
        </div>
        <div className="grid content-start gap-2 @3xl:pt-6">
          <span className="text-xs text-muted">On the shelf</span>
          <ArtworkButton slot="coverId" label="Cover" className="aspect-video rounded-xl" />
          <span className="truncate font-medium">{getScenarioTitle(scenario)}</span>
        </div>
      </div>
      <Item.Section className="mx-auto mt-10 max-w-4xl px-10">
        <Item.SectionTitle>Story</Item.SectionTitle>
        <Item.Group>
          {scenarioPieces.map((piece) => (
            <PieceRow
              key={piece.slug}
              scenarioId={scenario.id}
              piece={piece}
              documentId={scenario[piece.key]}
            />
          ))}
        </Item.Group>
      </Item.Section>
    </ScrollArea>
  );
}
