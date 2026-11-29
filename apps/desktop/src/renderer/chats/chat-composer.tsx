import { Composer, type ComposerProps } from "#renderer/chats/composer.tsx";
import { useFavoriteShortcuts } from "#renderer/models/favorite-shortcuts.ts";

type Props = Omit<ComposerProps, "autoFocus" | "onSend"> & Required<Pick<ComposerProps, "onSend">>;

export function ChatComposer(props: Props) {
  useFavoriteShortcuts(props.modelSelection);

  return (
    <div className="chat-column pb-6">
      <Composer {...props} autoFocus />
    </div>
  );
}
