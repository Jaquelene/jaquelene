import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { useRef } from "react";
import type { Chat } from "#bridge/chats.ts";
import { getDeleteLabel } from "#renderer/chats/get-delete-label.ts";

interface Props {
  chats: readonly Chat[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
}

export function DeleteChatsDialog({ chats, open, onOpenChange, onDelete }: Props) {
  const cancel = useRef<HTMLButtonElement>(null);
  const label = getDeleteLabel(chats.length);
  const [chat] = chats;

  return (
    <Dialog.AlertRoot open={open} onOpenChange={onOpenChange}>
      <Dialog.Content initialFocus={cancel}>
        <Dialog.Header>
          <Dialog.Title className="wrap-anywhere">
            {chat && chats.length === 1 ? `Delete “${chat.title}”?` : `${label}?`}
          </Dialog.Title>
          <Dialog.Description>This can’t be undone.</Dialog.Description>
        </Dialog.Header>
        <Dialog.Actions>
          <Dialog.Close render={<Dialog.Action className="text-danger" />} onClick={onDelete}>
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
