import type { ModelChoice } from "#bridge/providers.ts";
import { Composer, type ComposerProps } from "#renderer/chats/composer.tsx";
import { useFavoriteShortcuts } from "#renderer/models/favorite-shortcuts.ts";
import { useModelSelection } from "#renderer/models/model-choice.ts";

interface Props extends Pick<ComposerProps, "placeholder" | "onStop"> {
  chatChoice?: ModelChoice;
  onSend: NonNullable<ComposerProps["onSend"]>;
}

export function ChatComposer({ chatChoice, ...props }: Props) {
  const modelSelection = useModelSelection(chatChoice);
  useFavoriteShortcuts(modelSelection);

  return (
    <div className="chat-column pb-6">
      <Composer {...props} autoFocus modelSelection={modelSelection} />
    </div>
  );
}
