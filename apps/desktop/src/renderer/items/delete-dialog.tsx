import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { HoldButton } from "@jaquelene/ui/hold-button";
import { toasts } from "@jaquelene/ui/toast";
import type { ReactNode } from "react";
import type { DeletePrompt } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

interface Props {
  deletePrompt: DeletePrompt;
  onDelete: (ids: string[]) => Promise<void>;
  renderWarning?: (items: readonly ListItem[]) => ReactNode;
}

export function DeleteDialog({ deletePrompt, ...content }: Props) {
  return (
    <Dialog.AlertRoot handle={deletePrompt.handle}>
      {({ payload: items }) =>
        items && <DeleteDialogContent deletePrompt={deletePrompt} items={items} {...content} />
      }
    </Dialog.AlertRoot>
  );
}

interface ContentProps extends Props {
  items: readonly ListItem[];
}

function DeleteDialogContent({ deletePrompt, items, onDelete, renderWarning }: ContentProps) {
  const noun = deletePrompt.getNoun(items.length);
  const subject = items.length === 1 ? items[0].name : `${items.length} ${noun}`;

  async function deleteItems() {
    try {
      await onDelete(items.map(({ id }) => id));
    } catch {
      toasts.add({ title: `Couldn’t delete the ${noun}. Try again.` });
    }
  }

  return (
    <Dialog.Content>
      <Dialog.Title className="sr-only">{`Delete ${subject}`}</Dialog.Title>
      <Dialog.Subject>{subject}</Dialog.Subject>
      <Dialog.Description>
        <span>
          This can’t be undone.
          {renderWarning?.(items)}
        </span>
      </Dialog.Description>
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
          {`Hold to delete ${noun}`}
        </Dialog.Close>
      </Dialog.Actions>
    </Dialog.Content>
  );
}
