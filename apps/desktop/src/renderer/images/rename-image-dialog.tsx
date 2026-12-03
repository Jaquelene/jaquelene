import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { type SubmitEvent, useState } from "react";
import type { NamedAsset } from "#bridge/assets.ts";
import { renameImage } from "#renderer/assets/assets.ts";

export const renameImageDialog = Dialog.createHandle<NamedAsset>();

export function RenameImageDialog() {
  return (
    <Dialog.Root handle={renameImageDialog}>
      {({ payload: image }) =>
        image && (
          <Dialog.Content>
            <Dialog.Title className="sr-only">Rename image</Dialog.Title>
            <RenameImageForm {...image} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

function RenameImageForm({ id, name: currentName }: NamedAsset) {
  const [name, setName] = useState(currentName);
  const trimmedName = name.trim();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (trimmedName !== currentName) renameImage({ id, name: trimmedName });
    renameImageDialog.close();
  }

  return (
    <form onSubmit={submit}>
      <Dialog.Field>
        <Dialog.Input
          aria-label="Image name"
          placeholder="Image name"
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
