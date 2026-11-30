import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import PencilEdit02Icon from "@hugeicons-pro/core-stroke-rounded/PencilEdit02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { type SubmitEvent, useState } from "react";

interface Props {
  noun: string;
  name: string;
  onRename: (name: string) => void;
}

export function RenameButton({ className, noun, name, onRename }: Props & { className?: string }) {
  const [isOpen, setIsOpen] = useState(false);

  function rename(newName: string) {
    setIsOpen(false);
    onRename(newName);
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger
        render={<Button variant="ghost" className={className} />}
        aria-label={`Rename ${name}`}
      >
        <span className="truncate">{name}</span>
      </Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title className="sr-only">{`Rename ${noun}`}</Dialog.Title>
        <RenameForm noun={noun} name={name} onRename={rename} />
      </Dialog.Content>
    </Dialog.Root>
  );
}

function RenameForm({ noun, name, onRename }: Props) {
  const [text, setText] = useState(name);
  const newName = text.trim();
  const canRename = newName !== "" && newName !== name;

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (canRename) onRename(newName);
  }

  return (
    <form onSubmit={submit}>
      <Dialog.Field>
        <Dialog.Input
          aria-label="Name"
          value={text}
          onValueChange={setText}
          onFocus={(event) => event.currentTarget.select()}
        />
      </Dialog.Field>
      <Dialog.Actions>
        <Dialog.Action type="submit" disabled={!canRename}>
          <HugeiconsIcon icon={PencilEdit02Icon} />
          <span className="truncate">
            {canRename ? `Rename ${noun} to “${newName}”` : `Rename ${noun}`}
          </span>
        </Dialog.Action>
        <Dialog.Close render={<Dialog.Action />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Cancel
        </Dialog.Close>
      </Dialog.Actions>
    </form>
  );
}
