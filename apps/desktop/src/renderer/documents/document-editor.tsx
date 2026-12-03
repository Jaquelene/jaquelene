import {
  embedOpener,
  MarkdownEditor,
  type MarkdownEditorHandle,
  type TopExit,
  type TopHandle,
} from "@jaquelene/markdown/editor";
import { matchesShortcut, type Shortcut } from "@jaquelene/ui/keyboard";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type ClipboardEvent, type KeyboardEvent, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { defaultDocumentName } from "#bridge/documents.ts";
import { DocumentLinkMenu } from "#renderer/documents/document-link-menu.tsx";
import { renderDocumentChip, useFollowDocumentLink } from "#renderer/documents/document-link.tsx";
import { DocumentSourceContext } from "#renderer/documents/document-source.ts";
import {
  documentSourceKey,
  onDocumentChange,
  type OpenDocument,
} from "#renderer/documents/documents.ts";
import { EditingDocumentId } from "#renderer/documents/editing-document-id.ts";
import { imageEmbeds } from "#renderer/editor/image-embeds.tsx";
import { ImageMenu } from "#renderer/editor/image-menu.tsx";
import { documentLinkOpener, slashOpener } from "#renderer/editor/openers.ts";
import { SlashMenu } from "#renderer/editor/slash-menu.tsx";
import { inputCaretAt, inputCaretX } from "#renderer/input-caret.ts";
import { SaveError } from "#renderer/save-error.tsx";
import { useStore } from "#renderer/store.ts";

const triggerMenus = {
  [documentLinkOpener]: DocumentLinkMenu,
  [slashOpener]: SlashMenu,
  [embedOpener]: ImageMenu,
};

const undoShortcut: Shortcut = { key: "z", command: true };
const redoShortcut: Shortcut = { key: "y", command: true };

function replaceSelection(top: TopHandle, input: HTMLInputElement, text: string) {
  const { value, selectionStart, selectionEnd } = input;
  top.replace(selectionStart ?? value.length, selectionEnd ?? value.length, text);
}

function nameKeyAction(event: KeyboardEvent<HTMLInputElement>, top: TopHandle) {
  const input = event.currentTarget;
  const modified = event.shiftKey || event.altKey || event.metaKey || event.ctrlKey;
  if (event.key === "Enter") return () => replaceSelection(top, input, "\n");
  if (event.key === "ArrowDown" && !modified) return () => top.enter(inputCaretX(input));
  if (matchesShortcut(event.nativeEvent, undoShortcut)) {
    return event.shiftKey ? top.redo : top.undo;
  }
  if (matchesShortcut(event.nativeEvent, redoShortcut)) return top.redo;
}

interface Props {
  openDocument: OpenDocument;
  autoFocus?: "name" | "text" | undefined;
  scrollId?: string;
}

export function DocumentEditor({ openDocument, autoFocus, scrollId }: Props) {
  const { id, name, text } = useStore(openDocument);
  const editor = useRef<MarkdownEditorHandle>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const followDocumentLink = useFollowDocumentLink(openDocument.source);

  useEffect(
    () =>
      onDocumentChange(({ campaignId, document }) => {
        if (openDocument.source.key !== documentSourceKey(campaignId)) return;
        if (document.id !== openDocument.get().id) return;
        openDocument.set(document);
        editor.current?.setText(document.text);
        editor.current?.top.set(document.name);
      }),
    [openDocument],
  );

  function handleNameKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const top = editor.current?.top;
    if (!top || event.nativeEvent.isComposing) return;
    const action = nameKeyAction(event, top);
    if (!action) return;
    event.preventDefault();
    action();
  }

  function handleNamePaste(event: ClipboardEvent<HTMLInputElement>) {
    const top = editor.current?.top;
    const text = event.clipboardData.getData("text/plain");
    if (!top || !/[\r\n]/.test(text)) return;
    event.preventDefault();
    replaceSelection(top, event.currentTarget, text);
  }

  function focusName(at: TopExit) {
    const input = nameInput.current;
    if (!input) return;
    const caret = "x" in at ? inputCaretAt(input, at.x) : at.caret;
    input.focus();
    input.setSelectionRange(caret, caret);
  }

  return (
    <DocumentSourceContext value={openDocument.source}>
      <EditingDocumentId value={id}>
        <div className="flex h-full flex-col">
          <SaveError autosave={openDocument} />
          <ScrollArea
            className="document-viewport flex-1"
            contentClassName="document flex min-h-full flex-col"
            data-scroll-restoration-id={scrollId}
          >
            <input
              ref={nameInput}
              autoFocus={autoFocus === "name"}
              aria-label="Name"
              className="document-name bg-transparent font-medium outline-none"
              placeholder={defaultDocumentName}
              value={name}
              onChange={(event) => editor.current?.top.set(event.currentTarget.value)}
              onKeyDown={handleNameKeyDown}
              onPaste={handleNamePaste}
            />
            <MarkdownEditor
              ref={editor}
              autoFocus={autoFocus === "text"}
              className="flex-1"
              label="Text"
              variant="document"
              placeholder={`Start writing, type ${documentLinkOpener} to link a document or ${slashOpener} for commands…`}
              triggerMenus={triggerMenus}
              renderLink={renderDocumentChip}
              onFollowLink={followDocumentLink}
              embedRenderer={imageEmbeds}
              defaultValue={text}
              onChange={(newText) => openDocument.set({ ...openDocument.get(), text: newText })}
              top={{
                defaultValue: name,
                onChange: (newName) =>
                  flushSync(() => openDocument.set({ ...openDocument.get(), name: newName })),
                onExit: focusName,
              }}
            />
          </ScrollArea>
        </div>
      </EditingDocumentId>
    </DocumentSourceContext>
  );
}
