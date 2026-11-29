import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { HoldButton } from "@jaquelene/ui/hold-button";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import type { Chat } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";

interface Props {
  chats: readonly Chat[];
  openChatId: string | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteChatsDialog({ chats, openChatId, open, onOpenChange }: Props) {
  const navigate = useNavigate();
  const isSingle = chats.length === 1;
  const noun = isSingle ? "chat" : "chats";
  const subject = isSingle ? chats[0].title : `${chats.length} chats`;

  async function deleteChats() {
    const chatIds = chats.map(({ id }) => id);
    try {
      if (openChatId !== undefined && chatIds.includes(openChatId)) {
        await navigate({ to: "/", replace: true });
      }
      await callBackend((backend) => backend.DeleteChats({ chatIds }));
    } catch {
      toasts.add({ title: `Couldn’t delete the ${noun}. Try again.` });
    }
  }

  return (
    <Dialog.AlertRoot open={open} onOpenChange={onOpenChange}>
      <Dialog.Content>
        <Dialog.Title className="sr-only">{`Delete ${subject}`}</Dialog.Title>
        <Dialog.Subject>{subject}</Dialog.Subject>
        <Dialog.Description>This can’t be undone.</Dialog.Description>
        <Dialog.Actions>
          <Dialog.Close render={<Dialog.Action />}>
            <HugeiconsIcon icon={ArrowLeft01Icon} />
            Cancel
          </Dialog.Close>
          <Dialog.Close
            render={<Dialog.Action render={<HoldButton />} className="text-danger" />}
            onClick={() => void deleteChats()}
          >
            <HugeiconsIcon icon={Delete02Icon} />
            {`Hold to delete ${noun}`}
          </Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.AlertRoot>
  );
}
