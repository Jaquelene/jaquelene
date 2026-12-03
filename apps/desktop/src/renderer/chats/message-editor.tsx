import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownEditorHandle } from "@jaquelene/markdown/editor";
import { enterShortcut, escapeShortcut } from "@jaquelene/ui/keyboard";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useRef, useState } from "react";
import { ChatBusy, type ChatMessage } from "#bridge/chats.ts";
import { ComposerBox } from "#renderer/chats/composer-box.tsx";
import { editMessage } from "#renderer/chats/edit-message.ts";
import { createStore, useStore } from "#renderer/store.ts";
import { useShortcut } from "#renderer/use-shortcut.ts";

interface Props {
  chatId: string;
  message: ChatMessage;
  onClose: () => void;
}

export function MessageEditor({ chatId, message, onClose }: Props) {
  const editor = useRef<MarkdownEditorHandle>(null);
  const [draft] = useState(() => createStore(message.text));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();
  const newText = useStore(draft).trim();
  const canSave = newText !== "" && !isSaving;
  const noun = message.role === "user" ? "message" : "reply";

  const escapeScope = useRef<HTMLDivElement>(null);
  useShortcut(escapeShortcut, cancel, { scope: escapeScope });

  function cancel() {
    if (!isSaving) onClose();
  }

  async function save() {
    if (!canSave) return;
    if (newText === message.text.trim()) return onClose();

    setIsSaving(true);
    setError(undefined);
    try {
      await editMessage(chatId, message, newText);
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

  return (
    <div ref={escapeScope} className="chat-column pb-6">
      <ComposerBox
        editor={editor}
        draft={draft}
        autoFocus
        label={`Edit ${noun}`}
        onSubmit={() => void save()}
      >
        {error ? (
          <p role="alert" className="mr-auto text-danger">
            {error}
          </p>
        ) : (
          <p className="mr-auto text-muted">{`Editing ${noun}`}</p>
        )}
        <TooltipButton label="Cancel" shortcut={escapeShortcut} onClick={cancel}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
        <TooltipButton type="submit" label="Save" shortcut={enterShortcut} disabled={!canSave}>
          <HugeiconsIcon icon={Tick02Icon} />
        </TooltipButton>
      </ComposerBox>
    </div>
  );
}
