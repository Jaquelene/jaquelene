import type { ComponentProps, ReactNode } from "react";
import { Composer } from "#renderer/chats/composer/index.ts";
import { MessageComposer } from "#renderer/chats/message-composer/index.ts";
import { useKeepsFocus } from "#renderer/items/use-keeps-focus.ts";
import { useFavoriteShortcuts } from "#renderer/models/favorite-shortcuts.ts";

interface Props extends Omit<ComponentProps<typeof MessageComposer.Root>, "children"> {
  tray?: ReactNode;
}

export function CampaignComposer({ tray, ...props }: Props) {
  const keepsFocus = useKeepsFocus();
  useFavoriteShortcuts(props.modelSelection);

  return (
    <div className="chat-column pb-6">
      <MessageComposer.Root {...props}>
        {tray}
        <Composer.Form>
          <MessageComposer.Editor autoFocus={!keepsFocus} />
          <Composer.Actions>
            <MessageComposer.ModelPicker />
            <MessageComposer.Send />
          </Composer.Actions>
        </Composer.Form>
        <MessageComposer.Errors />
      </MessageComposer.Root>
    </div>
  );
}
