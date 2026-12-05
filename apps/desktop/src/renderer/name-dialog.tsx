import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { type SubmitEvent, useState } from "react";

export interface NameRequest {
  title: string;
  label: string;
  action: string;
  name: string;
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

function NameForm({ label, action, name: currentName, submit }: NameRequest) {
  const [name, setName] = useState(currentName);
  const trimmedName = name.trim();
  const changed = trimmedName !== "" && trimmedName !== currentName;

  function onSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!changed) return;
    submit(trimmedName);
    nameDialog.close();
  }

  return (
    <form onSubmit={onSubmit}>
      <Dialog.Field>
        <Dialog.Input aria-label={label} placeholder={label} value={name} onValueChange={setName} />
      </Dialog.Field>
      <Dialog.Actions>
        <Dialog.Action type="submit" disabled={!changed}>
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
