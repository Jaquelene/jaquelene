import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { type SubmitEvent, useState } from "react";
import { moveDocuments } from "#renderer/documents/documents.ts";

export interface FolderRequest {
  title: string;
  action: string;
  folder: string;
  documentIds: readonly string[];
}

export const folderDialog = Dialog.createHandle<FolderRequest>();

export function FolderDialog() {
  return (
    <Dialog.Root handle={folderDialog}>
      {({ payload: request }) =>
        request && (
          <Dialog.Content>
            <Dialog.Title className="sr-only">{request.title}</Dialog.Title>
            <FolderForm {...request} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

function FolderForm({ action, folder, documentIds }: FolderRequest) {
  const [name, setName] = useState(folder);
  const trimmedName = name.trim();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (trimmedName !== folder) moveDocuments(documentIds, trimmedName);
    folderDialog.close();
  }

  return (
    <form onSubmit={submit}>
      <Dialog.Field>
        <Dialog.Input
          aria-label="Folder name"
          placeholder="Folder name"
          value={name}
          onValueChange={setName}
        />
      </Dialog.Field>
      <Dialog.Actions>
        <Dialog.Action type="submit" disabled={trimmedName === ""}>
          <HugeiconsIcon icon={Tick02Icon} />
          {action}
        </Dialog.Action>
        <Dialog.Close render={<Dialog.Action />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Cancel
        </Dialog.Close>
      </Dialog.Actions>
    </form>
  );
}
