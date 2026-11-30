import {
  MarkdownEditor,
  type MarkdownEditorHandle,
  type Trigger,
} from "@jaquelene/markdown/editor";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type KeyboardEvent, useRef, useState } from "react";
import { pageScrollId } from "#renderer/app-shell/page-scroll.ts";
import { SlashMenu, slashOpener } from "#renderer/editor/slash-menu.tsx";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";
import { renderNoteLink } from "#renderer/notes/note-link.tsx";
import { NoteLinkMenu, noteLinkOpener } from "#renderer/notes/note-link-menu.tsx";
import { defaultNoteName, type OpenNote } from "#renderer/notes/notes.ts";
import { SaveError } from "#renderer/save-error.tsx";
import { useStore } from "#renderer/store.ts";

const openers = [noteLinkOpener, slashOpener];

function renderTrigger(trigger: Trigger) {
  const Menu = trigger.opener === slashOpener ? SlashMenu : NoteLinkMenu;
  return <Menu trigger={trigger} />;
}

export function NotePage({ loadedNote }: { loadedNote: OpenNote }) {
  const [openNote] = useState(loadedNote);
  const { name, text } = useStore(openNote);
  const keepsFocus = useKeepsFocus();
  const editor = useRef<MarkdownEditorHandle>(null);

  function handleNameKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || event.key !== "Enter") return;
    event.preventDefault();
    editor.current?.focus();
  }

  return (
    <div className="flex h-full flex-col">
      <SaveError autosave={openNote} />
      <ScrollArea
        className="flex-1"
        contentClassName="note flex min-h-full flex-col"
        data-scroll-restoration-id={pageScrollId}
      >
        <input
          autoFocus={name === "" && !keepsFocus}
          aria-label="Name"
          className="note-name bg-transparent font-medium outline-none placeholder:text-muted"
          placeholder={defaultNoteName}
          value={name}
          onChange={(event) => openNote.set({ ...openNote.get(), name: event.currentTarget.value })}
          onKeyDown={handleNameKeyDown}
        />
        <MarkdownEditor
          ref={editor}
          className="flex-1"
          label="Text"
          placeholder={`Start writing, type ${noteLinkOpener} to link a note or ${slashOpener} for commands…`}
          openers={openers}
          renderTrigger={renderTrigger}
          renderLink={renderNoteLink}
          defaultValue={text}
          onChange={(newText) => openNote.set({ ...openNote.get(), text: newText })}
        />
      </ScrollArea>
    </div>
  );
}
