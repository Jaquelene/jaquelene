import { Markdown } from "@jaquelene/markdown";
import { Dialog } from "@jaquelene/ui/dialog";
import type { KnowledgeSnapshot } from "#bridge/chats.ts";
import { getDocumentName } from "#bridge/documents.ts";
import { DialogClose } from "#renderer/dialog-close.tsx";
import { renderDocumentLink } from "#renderer/documents/document-link.tsx";

export const knowledgeDialog = Dialog.createHandle<KnowledgeSnapshot>();

export function KnowledgeDialog() {
  return (
    <Dialog.Root handle={knowledgeDialog}>
      {({ payload: snapshot }) =>
        snapshot && (
          <Dialog.Content className="w-160">
            <Dialog.Title>{getDocumentName(snapshot)}</Dialog.Title>
            <Dialog.Description>The version the AI got when it was shared.</Dialog.Description>
            <div className="max-h-96 overflow-y-auto border-y border-edge px-5 py-3 chat-text">
              <Markdown text={snapshot.text} renderLink={renderDocumentLink} />
            </div>
            <Dialog.Actions className="pt-2">
              <DialogClose>Close</DialogClose>
            </Dialog.Actions>
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}
