import { MarkdownEditor, type MarkdownEditorHandle } from "@jaquelene/markdown/editor";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type KeyboardEvent, useRef } from "react";
import { defaultEntryName } from "#bridge/entries.ts";
import { entryLinkOpener, slashOpener } from "#renderer/editor/openers.ts";
import { SlashMenu } from "#renderer/editor/slash-menu.tsx";
import { EditingEntryId } from "#renderer/entries/editing-entry-id.ts";
import { renderEntryChip } from "#renderer/entries/entry-link.tsx";
import { EntryLinkMenu } from "#renderer/entries/entry-link-menu.tsx";
import type { OpenEntry } from "#renderer/entries/entries.ts";
import { SaveError } from "#renderer/save-error.tsx";
import { useStore } from "#renderer/store.ts";

const triggerMenus = { [entryLinkOpener]: EntryLinkMenu, [slashOpener]: SlashMenu };

interface Props {
  openEntry: OpenEntry;
  autoFocus?: "name" | "text" | undefined;
  scrollId?: string;
}

export function EntryEditor({ openEntry, autoFocus, scrollId }: Props) {
  const { id, name, text } = useStore(openEntry);
  const editor = useRef<MarkdownEditorHandle>(null);

  function handleNameKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.key !== "Enter") return;
    event.preventDefault();
    editor.current?.focus();
  }

  return (
    <EditingEntryId value={id}>
      <div className="flex h-full flex-col">
        <SaveError autosave={openEntry} />
        <ScrollArea
          className="entry-viewport flex-1"
          contentClassName="entry flex min-h-full flex-col"
          data-scroll-restoration-id={scrollId}
        >
          <input
            autoFocus={autoFocus === "name"}
            aria-label="Name"
            className="entry-name bg-transparent font-medium outline-none placeholder:text-muted"
            placeholder={defaultEntryName}
            value={name}
            onChange={(event) =>
              openEntry.set({ ...openEntry.get(), name: event.currentTarget.value })
            }
            onKeyDown={handleNameKeyDown}
          />
          <MarkdownEditor
            ref={editor}
            autoFocus={autoFocus === "text"}
            className="flex-1"
            label="Text"
            variant="document"
            placeholder={`Start writing, type ${entryLinkOpener} to link an entry or ${slashOpener} for commands…`}
            triggerMenus={triggerMenus}
            renderLink={renderEntryChip}
            defaultValue={text}
            onChange={(newText) => openEntry.set({ ...openEntry.get(), text: newText })}
          />
        </ScrollArea>
      </div>
    </EditingEntryId>
  );
}
