import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { HoldButton } from "@jaquelene/ui/hold-button";
import { toasts } from "@jaquelene/ui/toast";
import type { ListItem } from "#renderer/selectable-list/list-item.ts";

export function createDeleteDialog() {
  return Dialog.createAlertHandle<readonly ListItem[]>();
}

interface Props {
  handle: ReturnType<typeof createDeleteDialog>;
  noun: string;
  onDelete: (ids: string[]) => Promise<void>;
}

export function DeleteDialog({ handle, noun, onDelete }: Props) {
  return (
    <Dialog.AlertRoot handle={handle}>
      {({ payload: items }) =>
        items && <DeleteDialogContent items={items} noun={noun} onDelete={onDelete} />
      }
    </Dialog.AlertRoot>
  );
}

interface ContentProps extends Omit<Props, "handle"> {
  items: readonly ListItem[];
}

function DeleteDialogContent({ items, noun, onDelete }: ContentProps) {
  const isSingle = items.length === 1;
  const nouns = isSingle ? noun : `${noun}s`;
  const subject = isSingle ? items[0].name : `${items.length} ${nouns}`;

  async function deleteItems() {
    try {
      await onDelete(items.map(({ id }) => id));
    } catch {
      toasts.add({ title: `Couldn’t delete the ${nouns}. Try again.` });
    }
  }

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
          onClick={() => void deleteItems()}
        >
          <HugeiconsIcon icon={Delete02Icon} />
          {`Hold to delete ${nouns}`}
        </Dialog.Close>
      </Dialog.Actions>
    </Dialog.Content>
  );
}
