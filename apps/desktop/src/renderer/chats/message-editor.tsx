import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useEffect, useRef, useState } from "react";
import { ChatBusy, type ChatMessage } from "#bridge/chats.ts";
import { ComposerBox } from "#renderer/chats/composer-box.tsx";
import { editMessage } from "#renderer/chats/edit-message.ts";
import { useEscape } from "#renderer/use-escape.ts";

interface Props {
  chatId: string;
  message: ChatMessage;
  onClose: () => void;
}

export function MessageEditor({ chatId, message, onClose }: Props) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(message.text);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();
  const newText = text.trim();
  const canSave = newText !== "" && !isSaving;
  const noun = message.role === "user" ? "message" : "reply";

  useEffect(() => {
    textarea.current?.focus();
    textarea.current?.setSelectionRange(-1, -1);
    textarea.current?.scrollIntoView({ block: "end" });
  }, []);

  useEscape(cancel);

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
    <div className="chat-column pb-6">
      <ComposerBox
        ref={textarea}
        label={`Edit ${noun}`}
        text={text}
        onTextChange={setText}
        onSubmit={() => void save()}
      >
        {error ? (
          <p role="alert" className="mr-auto px-1 text-danger">
            {error}
          </p>
        ) : (
          <p className="mr-auto px-1 text-muted">{`Editing ${noun}`}</p>
        )}
        <TooltipButton label="Cancel" shortcut="Esc" onClick={cancel}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
        <TooltipButton type="submit" label="Save" shortcut="↵" disabled={!canSave}>
          <HugeiconsIcon icon={Tick02Icon} />
        </TooltipButton>
      </ComposerBox>
    </div>
  );
}
