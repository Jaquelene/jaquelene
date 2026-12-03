import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { HoldButton } from "@jaquelene/ui/hold-button";
import { toasts } from "@jaquelene/ui/toast";
import { type ReactNode, useRef } from "react";
import type { DeletePrompt, DeleteRequest } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

interface Props {
  deletePrompt: DeletePrompt;
  onDelete: (ids: string[]) => Promise<void>;
  renderWarning?: (items: readonly ListItem[]) => ReactNode;
}

export function DeleteDialog({ deletePrompt, ...content }: Props) {
  return (
    <Dialog.AlertRoot handle={deletePrompt.handle}>
      {({ payload: request }) =>
        request && <DeleteDialogContent deletePrompt={deletePrompt} {...request} {...content} />
      }
    </Dialog.AlertRoot>
  );
}

export function quoteNames(names: Iterable<string>) {
  return Array.from(names, (name) => `“${name}”`).join(", ");
}

type ContentProps = Props & DeleteRequest;

function DeleteDialogContent({
  deletePrompt,
  items,
  finalFocus,
  onDelete,
  renderWarning,
}: ContentProps) {
  const popup = useRef<HTMLDivElement>(null);
  const noun = deletePrompt.getNoun(items.length);
  const subject = items.length === 1 ? items[0].name : `${items.length} ${noun}`;

  async function deleteItems() {
    try {
      await onDelete(items.map(({ id }) => id));
    } catch {
      toasts.add({ title: `Couldn’t delete the ${noun}. Try again.` });
    }
  }

  function getFinalFocus() {
    const { activeElement, body } = document;
    const hasMoved = activeElement !== body && !popup.current?.contains(activeElement);
    return hasMoved ? false : finalFocus();
  }

  return (
    <Dialog.Content ref={popup} finalFocus={getFinalFocus}>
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
