import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { type SubmitEvent, useState } from "react";
import { CloseAction } from "#renderer/close-action.tsx";

export interface NameRequest {
  title: string;
  label: string;
  action: string;
  name: string;
  stem?: (name: string) => string;
  submit: (name: string) => void;
}

export const nameDialog = Dialog.createHandle<NameRequest>();

export function NameDialog() {
  return (
    <Dialog.Root handle={nameDialog}>
      {({ payload: request }) =>
        request && (
          <Dialog.Content>
            <Dialog.Title className="sr-only">{request.title}</Dialog.Title>
            <NameForm {...request} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

function NameForm({
  label,
  action,
  name: currentName,
  stem = (name) => name,
  submit,
}: NameRequest) {
  const [name, setName] = useState(currentName);
  const trimmedName = name.trim();
  const newName = trimmedName !== "" && trimmedName !== currentName ? trimmedName : undefined;

  function onSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (newName) submit(newName);
    nameDialog.close();
  }

  return (
    <form onSubmit={onSubmit}>
      <Dialog.Field>
        <Dialog.Input
          aria-label={label}
          placeholder={label}
          value={name}
          onValueChange={setName}
          onFocus={(event) => event.currentTarget.setSelectionRange(0, stem(name).length)}
        />
      </Dialog.Field>
      <Dialog.Actions>
        <Dialog.Action type="submit" disabled={trimmedName === ""}>
          <HugeiconsIcon icon={Tick02Icon} />
          <span className="min-w-0 truncate">{newName ? `${action} to “${newName}”` : action}</span>
        </Dialog.Action>
        <CloseAction />
      </Dialog.Actions>
    </form>
  );
}
