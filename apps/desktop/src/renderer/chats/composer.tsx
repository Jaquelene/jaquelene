import { useRef } from "react";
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

  return (
    <div className="mx-auto w-full max-w-2xl px-6 pb-6">
      <ComposerForm
        autoFocus
        placeholder={placeholder}
        textareaRef={textarea}
        actions={
          <ModelPicker
            providers={providers}
            selected={selected}
            onChoose={choose}
            finalFocus={textarea}
          />
        }
        onSend={selected && ((text) => onSend({ text, choice: selected.choice }))}
        onStop={onStop}
      />
    </div>
  );
}
