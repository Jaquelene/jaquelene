import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Item } from "@jaquelene/ui/item";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { Link } from "@tanstack/react-router";
import { getDocumentName } from "#bridge/documents.ts";
import { scenarioDescriptionMaxLength, scenarioTitleMaxLength } from "#bridge/scenario-fields.ts";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { useDocumentSummary } from "#renderer/documents/documents.ts";
import { EditableArtwork } from "#renderer/scenarios/editable-artwork.tsx";
import { PlayButton } from "#renderer/scenarios/play-button.tsx";
import {
  type ScenarioPiece,
  scenarioPieceLink,
  scenarioPieces,
  updateScenario,
} from "#renderer/scenarios/scenarios.ts";
import { useOpenScenario } from "#renderer/scenarios/use-open-scenario.ts";
import { ScenarioTileCaption } from "#renderer/shelf/scenario-tile.tsx";
import { useStore } from "#renderer/store.ts";

interface PieceRowProps {
  scenarioId: string;
  piece: ScenarioPiece;
  documentId: string | null;
}

function PieceRow({ scenarioId, piece, documentId }: PieceRowProps) {
  const summary = useDocumentSummary(documentId ?? undefined);

  return (
    <Item.Root
      render={<Link {...scenarioPieceLink(scenarioId, piece)} />}
      className="interactive -mx-4 px-4 first:rounded-t-xl last:rounded-b-xl"
    >
      <span className="flex min-w-0 flex-1 items-start gap-3">
        <HugeiconsIcon icon={piece.icon} className="mt-px size-4.5 shrink-0 text-muted" />
        <Item.Content>
          <span>{piece.label}</span>
          <span className="truncate text-muted">{piece.description}</span>
        </Item.Content>
      </span>
      <Item.Control className="max-w-2/5 shrink text-muted [&_svg]:size-4">
        {summary && <span className="min-w-0 truncate">{getDocumentName(summary)}</span>}
        <HugeiconsIcon icon={ArrowRight01Icon} className="shrink-0" />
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
              />
            ))}
          </Item.Group>
        </Item.Section>
        <ShelfPreview />
      </Item.Sections>
    </ScrollArea>
  );
}
