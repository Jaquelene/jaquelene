import { MarkdownEditor, type MarkdownEditorHandle } from "@jaquelene/markdown/editor";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type ReactNode, type RefObject, type SubmitEvent, useEffect, useState } from "react";
import { DocumentLinkMenu } from "#renderer/documents/document-link-menu.tsx";
import { renderDocumentChip, useFollowDocumentLink } from "#renderer/documents/document-link.tsx";
import { documentLinkOpener } from "#renderer/editor/openers.ts";
import type { Store } from "#renderer/store.ts";

const triggerMenus = { [documentLinkOpener]: DocumentLinkMenu };

interface Props {
  editor: RefObject<MarkdownEditorHandle | null>;
  draft: Store<string>;
  label: string;
  placeholder?: string;
  autoFocus?: boolean;
  onSubmit: () => void;
  children: ReactNode;
}

export function ComposerBox({
  editor,
  draft,
  label,
  placeholder,
  autoFocus,
  onSubmit,
  children,
}: Props) {
  const [initialText] = useState(draft.get);
  const followDocumentLink = useFollowDocumentLink();

  useEffect(() => {
    const showDraft = () => editor.current?.setText(draft.get());
    showDraft();
    return draft.subscribe(showDraft);
  }, [editor, draft]);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form className="surface-raised -mx-px grid gap-2 rounded-2xl p-chat-gutter" onSubmit={submit}>
      <ScrollArea tabIndex={-1} className="-m-1 max-h-[35dvh]" contentClassName="p-1">
        <MarkdownEditor
          ref={editor}
          autoFocus={autoFocus}
          label={label}
          variant="message"
          className="min-h-12 chat-text"
          placeholder={placeholder}
          triggerMenus={triggerMenus}
          renderLink={renderDocumentChip}
          onFollowLink={followDocumentLink}
          defaultValue={initialText}
          onChange={draft.set}
          onSubmit={onSubmit}
        />
      </ScrollArea>
      <div className="flex items-center justify-end gap-1">{children}</div>
    </form>
  );
}
