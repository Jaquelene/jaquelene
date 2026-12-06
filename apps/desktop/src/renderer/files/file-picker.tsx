import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { type SubmitEvent, useMemo, useState } from "react";
import type { Entry, ListedFile } from "#bridge/entries.ts";
import type { FileKind } from "#bridge/file-kinds.ts";
import type { Filter } from "#bridge/file-query.ts";
import { EmptyState } from "#renderer/empty-state.tsx";
import { entryIcons, entryLook } from "#renderer/files/entry-look.tsx";
import { fileAdders } from "#renderer/files/file-adder.ts";
import { FolderTrail } from "#renderer/files/folder-trail.tsx";
import { fileSorting } from "#renderer/files/sorting.ts";
import { useFilePage } from "#renderer/files/use-file-page.ts";
import { useListedFile } from "#renderer/files/use-listed-file.ts";
import { useImageDrop } from "#renderer/images/use-image-drop.tsx";
import { TileGrid, useRevealAdded } from "#renderer/items/tile-grid.tsx";
import { useStore } from "#renderer/store.ts";

export interface FilePickRequest {
  kind: FileKind;
  title: string;
  action: string;
  selectedId?: string | undefined;
  hiddenIds?: ReadonlySet<string> | undefined;
  usedIds?: ReadonlySet<string> | undefined;
  onPick: (file: ListedFile) => void;
  onRemove?: (() => void) | undefined;
}

export const filePicker = Dialog.createHandle<FilePickRequest>();

const noFilter: Filter = [];
const noIds: ReadonlySet<string> = new Set();

const kindNouns: Readonly<Record<FileKind, string>> = { document: "documents", image: "images" };

export function FilePicker() {
  return (
    <Dialog.Root handle={filePicker}>
      {({ payload: request }) =>
        request && (
          <Dialog.Content className="flex h-[85vh] w-[85vw] flex-col">
            <Dialog.Title className="sr-only">{request.title}</Dialog.Title>
            <FilePickerForm {...request} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

function FilePickerForm({
  kind,
  action,
  selectedId: initialId,
  hiddenIds = noIds,
  usedIds = noIds,
  onPick,
  onRemove,
}: FilePickRequest) {
  const adder = fileAdders[kind];
  const noun = kindNouns[kind];
  const selectedFolderId = useListedFile(initialId)?.folderId ?? null;
  const [openedFolderId, setFolderId] = useState<string | null>();
  const folderId = openedFolderId === undefined ? selectedFolderId : openedFolderId;
  const [text, setText] = useState("");
  const [selectedId, setSelectedId] = useState(initialId);
  const [initialReveal] = useState(() =>
    initialId === undefined ? undefined : { itemId: initialId },
  );
  const { reveal, revealAdded } = useRevealAdded(() => setText(""));
  const { page, loadMore } = useFilePage({
    folderId,
    kind,
    text,
    filter: noFilter,
    sorting: useStore(fileSorting),
    reveal: reveal?.itemId ?? initialId,
  });
  const shown = useMemo(
    () => (page?.entries ?? []).filter(({ id }) => !hiddenIds.has(id)),
    [page, hiddenIds],
  );
  const look = useMemo(
    () => ({
      ...entryLook,
      detail: (entry: Entry) => (usedIds.has(entry.id) ? "Used before" : entryLook.detail?.(entry)),
    }),
    [usedIds],
  );
  const { dropProps, overlay } = useImageDrop(revealAdded, {
    pastesAnywhere: adder?.acceptsFiles,
    folderId,
  });

  function findFile(id: string | undefined) {
    const entry = shown.find((shownEntry) => shownEntry.id === id);
    return entry?.kind === "folder" ? undefined : entry;
  }

  function pick(file: ListedFile) {
    onPick(file);
    filePicker.close();
  }

  function openFolder(id: string | null) {
    setText("");
    setFolderId(id);
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const file = findFile(selectedId);
    if (file) pick(file);
  }

  return (
    <form
      className="relative flex min-h-0 flex-1 flex-col"
      onSubmit={submit}
      {...(adder?.acceptsFiles && dropProps)}
    >
      <Dialog.Field className="flex shrink-0 items-center gap-3 border-b border-line">
        <HugeiconsIcon icon={Search01Icon} className="size-4.5 shrink-0 text-muted" />
        <Dialog.Input
          aria-label={`Search ${noun}`}
          placeholder={`Search ${noun}`}
          value={text}
          onValueChange={setText}
        />
        {adder && (
          <adder.Menu
            folderId={folderId}
            selectedId={selectedId}
            onAdded={revealAdded}
            onLeave={() => filePicker.close()}
          />
        )}
      </Dialog.Field>
      <div className="flex h-10 shrink-0 items-center border-b border-line px-3">
        <FolderTrail
          folderId={folderId}
          linkTo={(id) => <button type="button" onClick={() => openFolder(id)} />}
        />
      </div>
      {shown.length > 0 ? (
        <TileGrid
          items={shown}
          look={look}
          tileSize="large"
          reveal={reveal ?? initialReveal}
          selectedIds={new Set(selectedId === undefined ? [] : [selectedId])}
          onSelect={(id) => {
            if (findFile(id)) setSelectedId(id);
          }}
          onOpen={(entry) => (entry.kind === "folder" ? openFolder(entry.id) : pick(entry))}
          onEndReached={loadMore}
        />
      ) : (
        page &&
        (text.trim() === "" ? (
          <EmptyState icon={entryIcons[kind]} title={`No ${noun} here`} hint={adder?.hint} />
        ) : (
          <EmptyState icon={Search01Icon} title={`No ${noun} match`} hint="Try another search." />
        ))
      )}
      <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line p-3">
        {onRemove && (
          <Dialog.Close
            render={<Button type="button" variant="ghost" className="mr-auto" />}
            onClick={onRemove}
          >
            <HugeiconsIcon icon={Delete02Icon} />
            Remove
          </Dialog.Close>
        )}
        <Dialog.Close render={<Button type="button" variant="ghost" />}>Cancel</Dialog.Close>
        <Button type="submit" disabled={findFile(selectedId) === undefined}>
          {action}
        </Button>
      </footer>
      {overlay}
    </form>
  );
}
