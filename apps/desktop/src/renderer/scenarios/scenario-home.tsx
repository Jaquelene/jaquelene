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

function PieceExcerpt({ openDocument }: { openDocument: OpenDocument }) {
  const { name, text } = useStore(openDocument);
  const replaceLinks = createDocumentLinkReplacer(useStore(documents) ?? []);
  const excerpt = replaceLinks(text)
    .replace(/[#*_>`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return (
    <>
      <span className="font-serif text-base">{getDocumentName({ name })}</span>
      {excerpt && <p className="line-clamp-2 text-muted">{excerpt}</p>}
    </>
  );
}

function WrittenPiece({ documentId }: { documentId: string }) {
  const openDocument = useLoadedDocument(documentId);
  return openDocument && <PieceExcerpt openDocument={openDocument} />;
}

function PieceCard({
  scenarioId,
  piece,
  documentId,
}: {
  scenarioId: string;
  piece: ScenarioPiece;
  documentId: string | null;
}) {
  return (
    <Link
      {...scenarioPieceLink(scenarioId, piece)}
      className={`grid content-start gap-1.5 rounded-xl border p-3.5 transition-colors ${documentId ? "surface-panel hover:border-placeholder" : "border-dashed border-line text-muted hover:border-placeholder hover:text-foreground"}`}
    >
      <span className="text-xs tracking-wider text-muted uppercase">{piece.label}</span>
      {documentId ? (
        <WrittenPiece documentId={documentId} />
      ) : (
        <span className="font-medium">Write the {piece.label.toLowerCase()}</span>
      )}
    </Link>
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
      <section aria-label="Story" className="mx-auto mt-10 grid max-w-4xl gap-2.5 px-10">
        <h2 className="text-muted">Story</h2>
        <div className="grid gap-2.5 @2xl:grid-cols-2">
          {scenarioPieces.map((piece) => (
            <PieceCard
              key={piece.slug}
              scenarioId={scenario.id}
              piece={piece}
              documentId={scenario[piece.key]}
            />
          ))}
        </div>
      </section>
    </ScrollArea>
  );
}
