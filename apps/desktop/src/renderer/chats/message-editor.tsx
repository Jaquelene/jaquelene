import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { type KeyboardEvent, type SubmitEvent, use, useEffect, useRef, useState } from "react";
import { ChatBusy } from "#bridge/chats.ts";
import { HoldTranscriptContext } from "#renderer/chats/hold-transcript.ts";

interface Props {
  initialText: string;
  onSave: (text: string) => Promise<void>;
  onClose: () => void;
}

export function MessageEditor({ initialText, onSave, onClose }: Props) {
  const holdTranscript = use(HoldTranscriptContext);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(initialText);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string>();
  const newText = text.trim();
  const canSave = newText !== "" && !isSaving;

  useEffect(() => {
    textarea.current?.focus({ preventScroll: true });
    textarea.current?.setSelectionRange(-1, -1);
  }, []);

  function close() {
    holdTranscript();
    onClose();
  }

  async function save() {
    if (!canSave) return;
    if (text === initialText) return close();

    setIsSaving(true);
    setError(undefined);
    try {
      await onSave(newText);
      close();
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
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    } else if (event.key === "Enter" && event.metaKey) {
      event.preventDefault();
      void save();
    }
  }

  return (
    <form
      className="surface-raised grid gap-2 rounded-2xl p-3"
      onSubmit={submit}
      onKeyDown={handleKeyDown}
    >
      <textarea
        ref={textarea}
        aria-label="Edit message"
        className="chat-input"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
      />
      <div className="flex items-center justify-end gap-1">
        {error && (
          <p role="alert" className="mr-auto px-1 text-danger">
            {error}
          </p>
        )}
        <TooltipButton label="Cancel" shortcut="Esc" onClick={close}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
        <TooltipButton type="submit" label="Save" shortcut="⌘↵" disabled={!canSave}>
          <HugeiconsIcon icon={Tick02Icon} />
        </TooltipButton>
      </div>
    </form>
  );
}
