import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { type SubmitEvent, useState } from "react";
import type { NamedAsset } from "#bridge/assets.ts";
import { renameFile } from "#renderer/assets/assets.ts";
import type { ItemAction } from "#renderer/items/item-action.tsx";

export const renameFileDialog = Dialog.createHandle<NamedAsset>();

export const renameFileAction: ItemAction<"rename"> = {
  id: "rename",
  label: "Rename",
  menuLabel: "Rename…",
  icon: PencilEdit02Icon,
  shortcut: { key: "F2" },
};

export function RenameFileDialog() {
  return (
    <Dialog.Root handle={renameFileDialog}>
      {({ payload: file }) =>
        file && (
          <Dialog.Content>
            <Dialog.Title className="sr-only">Rename file</Dialog.Title>
            <RenameFileForm {...file} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

function RenameFileForm({ id, name: currentName }: NamedAsset) {
  const [name, setName] = useState(currentName);
  const trimmedName = name.trim();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (trimmedName !== currentName) renameFile({ id, name: trimmedName });
    renameFileDialog.close();
  }

  return (
    <form onSubmit={submit}>
      <Dialog.Field>
        <Dialog.Input
          aria-label="File name"
          placeholder="File name"
          value={name}
          onValueChange={setName}
        />
      </Dialog.Field>
      <Dialog.Actions>
        <Dialog.Action type="submit" disabled={trimmedName === ""}>
          <HugeiconsIcon icon={Tick02Icon} />
          Rename
        </Dialog.Action>
        <Dialog.Close render={<Dialog.Action />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Cancel
        </Dialog.Close>
      </Dialog.Actions>
    </form>
  );
}
