import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Kbd } from "@jaquelene/ui/kbd";
import { Schema } from "effect";
import { type SubmitEvent, useState } from "react";
import type { AssistantAttachment } from "#bridge/assistant.ts";
import type { Entry } from "#bridge/entries.ts";
import { FileKind } from "#bridge/file-kinds.ts";
import type { Filter } from "#bridge/file-query.ts";
import type { NamedFile } from "#bridge/files.ts";
import { EmptyState } from "#renderer/empty-state.tsx";
import { pasteShortcut, useAddActions } from "#renderer/files/add-actions.tsx";
import { AddMenu } from "#renderer/files/add-menu.tsx";
import { entryIcons, entryLook } from "#renderer/files/entry-look.tsx";
import { FolderTrail } from "#renderer/files/folder-trail.tsx";
import { useFolderTrail } from "#renderer/files/folders.ts";
import { fileSorting } from "#renderer/files/sorting.ts";
import { useFilePage } from "#renderer/files/use-file-page.ts";
import { useListedFile } from "#renderer/files/use-listed-file.ts";
import { useImageDrop } from "#renderer/images/use-image-drop.tsx";
import { TileGrid, useRevealAdded } from "#renderer/items/tile-grid.tsx";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

export interface FilePickRequest {
  kind: FileKind;
  title: string;
  action: string;
  selectedId?: string | undefined;
  hiddenIds?: ReadonlySet<string> | undefined;
  usedIds?: ReadonlySet<string> | undefined;
  onPick: (file: NamedFile) => void;
  onRemove?: (() => void) | undefined;
  attachment?: AssistantAttachment | undefined;
}

export const filePicker = Dialog.createHandle<FilePickRequest>();

const noFilter: Filter = [];
const noIds: ReadonlySet<string> = new Set();

const lastFolders = createPreference(
  "filePicker.lastFolders",
  Schema.Record(FileKind, Schema.NullOr(Schema.String)),
  { document: null, image: null },
);

const kindNouns: Readonly<Record<FileKind, string>> = { document: "documents", image: "images" };

function PasteHint() {
  return (
    <p className="inline-flex items-center gap-1.5">
      Paste <Kbd shortcut={pasteShortcut} /> or drop one here
    </p>
  );
}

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
  attachment,
}: FilePickRequest) {
  const noun = kindNouns[kind];
  const selectedFile = useListedFile(initialId);
  const lastFolderId = useFolderTrail(useStore(lastFolders)[kind]).at(-1)?.id ?? null;
  const startFolderId = selectedFile ? selectedFile.folderId : lastFolderId;
  const [openedFolderId, setFolderId] = useState<string | null>();
  const folderId = openedFolderId === undefined ? startFolderId : openedFolderId;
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
  const shown = (page?.entries ?? []).filter(({ id }) => !hiddenIds.has(id));
  const look = {
    ...entryLook,
    detail: (entry: Entry) => (usedIds.has(entry.id) ? "Used before" : entryLook.detail?.(entry)),
  };
  const actions = useAddActions({
    folderId,
    onAdded: revealAdded,
    onCreated: onPick,
    onLeave: () => filePicker.close(),
    imageIds: selectedId === undefined ? [] : [selectedId],
    attachment,
  }).filter(({ adds }) => adds === kind);
  const acceptsFiles = actions.some(({ id }) => id === "paste");
  const { dropProps, overlay } = useImageDrop(revealAdded, {
    pastesAnywhere: acceptsFiles,
    folderId,
  });

  function findFile(id: string | undefined) {
    const entry = shown.find((shownEntry) => shownEntry.id === id);
    return entry?.kind === "folder" ? undefined : entry;
  }

  function pick(file: NamedFile) {
    onPick(file);
    filePicker.close();
  }

  function openFolder(id: string | null) {
    setText("");
    setFolderId(id);
    lastFolders.set({ ...lastFolders.get(), [kind]: id });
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
      {...(acceptsFiles && dropProps)}
    >
      <Dialog.Field className="flex shrink-0 items-center gap-3 border-b border-line">
        <HugeiconsIcon icon={Search01Icon} className="size-4.5 shrink-0 text-muted" />
        <Dialog.Input
          aria-label={`Search ${noun}`}
          placeholder={`Search ${noun}`}
          value={text}
          onValueChange={setText}
        />
        <AddMenu actions={actions} />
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
          <EmptyState
            icon={entryIcons[kind]}
            title={`No ${noun} here`}
            hint={acceptsFiles && <PasteHint />}
          />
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
