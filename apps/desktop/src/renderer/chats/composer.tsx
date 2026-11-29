import { useRef, useState } from "react";
import type { ModelChoice } from "#bridge/providers.ts";
import { ComposerForm } from "#renderer/chats/composer-form.tsx";
import { useModelChoice } from "#renderer/models/model-choice.ts";
import { ModelPicker } from "#renderer/models/model-picker.tsx";

interface Props {
  placeholder: string;
  chatChoice?: ModelChoice;
  onSend: (message: { text: string; choice: ModelChoice }) => Promise<unknown>;
  onStop?: () => void;
}

export function Composer({ placeholder, chatChoice, onSend, onStop }: Props) {
  const { providers, selected, choose } = useModelChoice(chatChoice);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const message = text.trim();
  const canSend = message !== "" && selected !== undefined && !sending && !onStop;

  async function send() {
    if (!canSend) return;
    setText("");
    setSending(true);
    setFailed(false);
    try {
      await onSend({ text: message, choice: selected.choice });
    } catch {
      setText((typed) => (typed === "" ? message : `${message}\n\n${typed}`));
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-2 px-6 pb-6">
      <ComposerForm
        autoFocus
        textareaRef={textarea}
        placeholder={placeholder}
        text={text}
        canSend={canSend}
        onTextChange={setText}
        onSend={() => void send()}
        onStop={onStop}
        actions={
          <ModelPicker
            providers={providers}
            selected={selected}
            onChoose={choose}
            finalFocus={textarea}
          />
        }
      />
      {failed && (
        <p role="alert" className="text-xs text-danger">
          Couldn’t send your message. Try again.
        </p>
      )}
    </div>
  );
}
