import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { toasts } from "@jaquelene/ui/toast";
import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import type { Chat } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { getDeleteLabel } from "#renderer/chats/get-delete-label.ts";

interface Props {
  chats: readonly Chat[];
  openChatId: string | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteChatsDialog({ chats, openChatId, open, onOpenChange }: Props) {
  const navigate = useNavigate();
  const cancel = useRef<HTMLButtonElement>(null);
  const label = getDeleteLabel(chats.length);

  async function deleteChats() {
    const chatIds = chats.map(({ id }) => id);
    try {
      if (openChatId !== undefined && chatIds.includes(openChatId)) {
        await navigate({ to: "/", replace: true });
      }
      await callBackend((backend) => backend.DeleteChats({ chatIds }));
    } catch {
      toasts.add({
        title: `Couldn’t delete the ${chats.length === 1 ? "chat" : "chats"}. Try again.`,
      });
    }
  }

  return (
    <Dialog.AlertRoot open={open} onOpenChange={onOpenChange}>
      <Dialog.Content initialFocus={cancel}>
        <Dialog.Header>
          <Dialog.Title className="wrap-anywhere">
            {chats.length === 1 ? `Delete “${chats[0].title}”?` : `${label}?`}
          </Dialog.Title>
          <Dialog.Description>This can’t be undone.</Dialog.Description>
        </Dialog.Header>
        <Dialog.Actions>
          <Dialog.Close
            render={<Dialog.Action className="text-danger" />}
            onClick={() => void deleteChats()}
          >
            <HugeiconsIcon icon={Delete02Icon} />
            {label}
          </Dialog.Close>
          <Dialog.Close ref={cancel} render={<Dialog.Action />}>
            <HugeiconsIcon icon={ArrowLeft01Icon} />
            Cancel
          </Dialog.Close>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog.AlertRoot>
  );
}
