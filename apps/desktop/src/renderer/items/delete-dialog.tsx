import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { HoldButton } from "@jaquelene/ui/hold-button";
import { toasts } from "@jaquelene/ui/toast";
import { useRef } from "react";
import type { DeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

interface Props {
  deletePrompt: DeletePrompt;
  onDelete: (ids: string[]) => Promise<void>;
}

export function DeleteDialog({ deletePrompt, onDelete }: Props) {
  const confirmedItems = useRef<readonly ListItem[]>(undefined);

  async function deleteConfirmedItems() {
    const items = confirmedItems.current;
    confirmedItems.current = undefined;
    if (!items) return;
    try {
      await onDelete(items.map(({ id }) => id));
    } catch {
      toasts.add({
        title: `Couldn’t delete the ${deletePrompt.getNoun(items.length)}. Try again.`,
      });
    }
  }

  return (
    <Dialog.AlertRoot
      handle={deletePrompt.handle}
      onOpenChangeComplete={(open) => {
        if (!open) void deleteConfirmedItems();
      }}
    >
      {({ payload: items }) =>
        items && (
          <DeleteDialogContent
            deletePrompt={deletePrompt}
            items={items}
            onConfirm={() => {
              confirmedItems.current = items;
            }}
          />
        )
      }
    </Dialog.AlertRoot>
  );
}

interface ContentProps extends Pick<Props, "deletePrompt"> {
  items: readonly ListItem[];
  onConfirm: () => void;
}

function DeleteDialogContent({ deletePrompt, items, onConfirm }: ContentProps) {
  const noun = deletePrompt.getNoun(items.length);
  const subject = items.length === 1 ? items[0].name : `${items.length} ${noun}`;

  return (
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
          onClick={onConfirm}
        >
          <HugeiconsIcon icon={Delete02Icon} />
          {`Hold to delete ${noun}`}
        </Dialog.Close>
      </Dialog.Actions>
    </Dialog.Content>
  );
}
