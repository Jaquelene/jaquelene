import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { MarkdownEditor } from "@jaquelene/markdown/editor";
import { Dialog } from "@jaquelene/ui/dialog";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type KeyboardEvent, type RefObject, type SubmitEvent, useState } from "react";
import { ChatBusy, type ChatMessage } from "#bridge/chats.ts";
import { editMessage } from "#renderer/chats/edit-message.ts";

interface Props {
  handle: Dialog.Handle<ChatMessage>;
  chatId: string;
  finalFocus: RefObject<HTMLElement | null>;
}

export function MessageEditor({ handle, chatId, finalFocus }: Props) {
  return (
    <Dialog.Root handle={handle} disablePointerDismissal>
      {({ payload: message }) =>
        message && (
          <Dialog.Content className="w-160" initialFocus={false} finalFocus={finalFocus}>
            <Dialog.Title className="sr-only">Edit message</Dialog.Title>
            <MessageForm
              initialText={message.text}
              onSave={(text) => editMessage(chatId, message, text)}
              onClose={() => handle.close()}
            />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

interface FormProps {
  initialText: string;
  onSave: (text: string) => Promise<void>;
  onClose: () => void;
}

function MessageForm({ initialText, onSave, onClose }: FormProps) {
  const [text, setText] = useState(initialText);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();
  const newText = text.trim();
  const canSave = newText !== "" && !isSaving;

  async function save() {
    if (!canSave) return;
    if (text === initialText) return onClose();

    setIsSaving(true);
    setError(undefined);
    try {
      await onSave(newText);
      onClose();
    } catch (cause) {
      setIsSaving(false);
      setError(
        cause instanceof ChatBusy
          ? "Wait for the reply to finish, then save again."
          : "Couldn’t save your changes. Try again.",
      );
    }
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    void save();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "Enter" || !event.metaKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void save();
  }

  return (
    <form onSubmit={submit} onKeyDownCapture={handleKeyDown}>
      <ScrollArea tabIndex={-1} className="max-h-[60dvh]">
        <MarkdownEditor
          className="min-h-32 chat-text [--markdown-editor-padding:--spacing(5)]"
          label="Message"
          placeholder="Write a message…"
          defaultValue={initialText}
          autoFocus
          onChange={setText}
        />
      </ScrollArea>
      {error && (
        <p role="alert" className="px-5 pb-3 text-danger">
          {error}
        </p>
      )}
      <Dialog.Actions>
        <Dialog.Action type="submit" aria-keyshortcuts="Meta+Enter" disabled={!canSave}>
          <HugeiconsIcon icon={Tick02Icon} />
          Save
          <span aria-hidden className="ml-auto text-muted">
            ⌘↵
          </span>
        </Dialog.Action>
        <Dialog.Close render={<Dialog.Action />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Cancel
        </Dialog.Close>
      </Dialog.Actions>
    </form>
  );
}
