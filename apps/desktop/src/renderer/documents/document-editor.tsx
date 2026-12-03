import { embedOpener, MarkdownEditor, type MarkdownEditorHandle } from "@jaquelene/markdown/editor";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type KeyboardEvent, useEffect, useRef } from "react";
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
import { SaveError } from "#renderer/save-error.tsx";
import { useStore } from "#renderer/store.ts";

const triggerMenus = {
  [documentLinkOpener]: DocumentLinkMenu,
  [slashOpener]: SlashMenu,
  [embedOpener]: ImageMenu,
};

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
      }),
    [openDocument],
  );

  function rename(newName: string) {
    openDocument.set({ ...openDocument.get(), name: newName });
  }

  function splitName({ value, selectionStart, selectionEnd }: HTMLInputElement) {
    rename(value.slice(0, selectionStart ?? value.length));
    editor.current?.enterTop(value.slice(selectionEnd ?? value.length));
  }

  function handleNameKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    const modified = event.shiftKey || event.altKey || event.metaKey || event.ctrlKey;
    if (event.key === "Enter") {
      event.preventDefault();
      splitName(event.currentTarget);
    } else if (event.key === "ArrowDown" && !modified) {
      event.preventDefault();
      editor.current?.enterTop();
    }
  }

  function joinName(carried: string) {
    const input = nameInput.current;
    if (!input) return;
    const joint = input.value.length;
    if (carried) flushSync(() => rename(input.value + carried));
    input.focus();
    input.setSelectionRange(joint, joint);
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
              onChange={(event) => rename(event.currentTarget.value)}
              onKeyDown={handleNameKeyDown}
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
              onExitTop={joinName}
            />
          </ScrollArea>
        </div>
      </EditingDocumentId>
    </DocumentSourceContext>
  );
}
