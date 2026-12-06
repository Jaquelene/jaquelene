import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Breadcrumbs } from "@jaquelene/ui/breadcrumbs";
import { Dialog } from "@jaquelene/ui/dialog";
import { matchesShortcut } from "@jaquelene/ui/keyboard";
import { Separator } from "@jaquelene/ui/separator";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import { getEntryName } from "#bridge/entries.ts";
import { HeaderActionsTarget } from "#renderer/app-shell/header-actions.tsx";
import { DocumentWorkspace } from "#renderer/documents/document-workspace.tsx";
import { entryCommands } from "#renderer/files/entry-commands.ts";
import { fileReveal } from "#renderer/files/files-view.ts";
import { FolderTrail } from "#renderer/files/folder-trail.tsx";
import { useListedFile } from "#renderer/files/use-listed-file.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { FileCards } from "#renderer/viewer/file-cards.tsx";
import { ImageStage } from "#renderer/viewer/image-stage.tsx";
import {
  nextShortcut,
  Pager,
  type PagerActions,
  previousShortcut,
  usePager,
} from "#renderer/viewer/pager.tsx";
import { Unavailable } from "#renderer/viewer/unavailable.tsx";
import { useViewedFile, type ViewedFile } from "#renderer/viewer/use-viewed-file.ts";
import { useCloseFile, useShowFile, useViewedFileId } from "#renderer/viewer/viewer-history.ts";
import { rememberVisit } from "#renderer/visits.ts";

const arrowKeyOwners =
  "input, textarea, select, [contenteditable], [role=menu], [role=listbox], [role=radiogroup], [role=tablist], [role=slider]";

function ownsArrowKeys(target: EventTarget) {
  return target instanceof Element && target.closest(arrowKeyOwners) !== null;
}

function findPageTurn(event: KeyboardEvent, { onPrevious, onNext }: PagerActions) {
  const isOwn = event.target instanceof Node && event.currentTarget.contains(event.target);
  if (!isOwn || event.altKey || event.shiftKey || ownsArrowKeys(event.target)) return undefined;
  if (matchesShortcut(event.nativeEvent, previousShortcut)) return onPrevious;
  if (matchesShortcut(event.nativeEvent, nextShortcut)) return onNext;
  return undefined;
}

type Listed = NonNullable<ReturnType<typeof useListedFile>>;

function FileTitle({ listed, name }: { listed: Listed | undefined; name: string }) {
  if (!listed) return <span className="block truncate">{name}</span>;
  const { kind, id, folderId } = listed;

  return (
    <ItemTitle item={{ kind, id, name: listed.name }} name={name} commands={entryCommands}>
      <FolderTrail folderId={folderId}>
        <Breadcrumbs.Item render={<span />} aria-current="page">
          <span className="truncate">{name}</span>
        </Breadcrumbs.Item>
      </FolderTrail>
    </ItemTitle>
  );
}

function FileStage({ viewed }: { viewed: ViewedFile }) {
  if (viewed.kind === "image")
    return <ImageStage imageId={viewed.id} provenance={viewed.provenance} />;
  const { openDocument } = viewed;

  return (
    <DocumentWorkspace
      openDocument={openDocument}
      autoFocus={openDocument.get().name === "" ? "name" : undefined}
      details={<FileCards fileId={viewed.id} provenance={viewed.provenance} />}
    />
  );
}

function nameOf(viewed: ViewedFile | null | undefined, listed: Listed | undefined) {
  if (listed) return getEntryName(listed);
  return viewed?.kind === "document" ? getDocumentName(viewed.openDocument.get()) : "";
}

function ViewerContent({ fileId, onClose }: { fileId: string; onClose: () => void }) {
  const viewed = useViewedFile(fileId);
  const pager = usePager(fileId, useShowFile());
  const listed = useListedFile(viewed?.id);
  const name = nameOf(viewed, listed);
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const popup = useRef<HTMLDivElement>(null);

  useEffect(() => rememberVisit(fileId), [fileId]);

  function handleKeyDown(event: KeyboardEvent) {
    const turnPage = pager && findPageTurn(event, pager);
    if (!turnPage) return;
    event.preventDefault();
    turnPage();
  }

  return (
    <Dialog.Content
      ref={popup}
      aria-label={name}
      initialFocus={popup}
      className="flex h-full w-full flex-col"
      onKeyDown={handleKeyDown}
    >
      <header className="flex h-12 shrink-0 items-center gap-1.5 border-b border-line px-3">
        <div className="mr-auto min-w-0 pl-1 font-medium">
          <FileTitle listed={listed} name={name} />
        </div>
        {pager && (
          <>
            <Pager {...pager} />
            <Separator />
          </>
        )}
        <div ref={setActions} className="flex shrink-0 items-center gap-1.5" />
        <TooltipButton label="Close" onClick={onClose}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </header>
      <div className="min-h-0 flex-1">
        <HeaderActionsTarget value={actions}>
          {viewed === null ? (
            <Unavailable />
          ) : (
            viewed && <FileStage key={viewed.id} viewed={viewed} />
          )}
        </HeaderActionsTarget>
      </div>
    </Dialog.Content>
  );
}

export function FileViewer() {
  const fileId = useViewedFileId();
  const close = useCloseFile();
  const [shownId, setShownId] = useState(fileId);
  if (fileId !== undefined && fileId !== shownId) setShownId(fileId);

  useEffect(() => {
    if (fileId === undefined && shownId !== undefined) fileReveal.set({ itemId: shownId });
  }, [fileId, shownId]);

  return (
    <Dialog.Root open={fileId !== undefined} onOpenChange={(open) => !open && close()}>
      {shownId !== undefined && <ViewerContent fileId={shownId} onClose={close} />}
    </Dialog.Root>
  );
}
