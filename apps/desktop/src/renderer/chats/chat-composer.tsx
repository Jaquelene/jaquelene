import { ChatFooter } from "#renderer/chats/chat-footer.tsx";
import { Composer, type ComposerProps } from "#renderer/chats/composer.tsx";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";
import { useFavoriteShortcuts } from "#renderer/models/favorite-shortcuts.ts";

type Props = Omit<ComposerProps, "autoFocus" | "onSend"> & Required<Pick<ComposerProps, "onSend">>;

export function ChatComposer(props: Props) {
  const keepsFocus = useKeepsFocus();
  useFavoriteShortcuts(props.modelSelection);

  return (
    <ChatFooter>
      <Composer {...props} autoFocus={!keepsFocus} />
    </ChatFooter>
  );
}
