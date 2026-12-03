import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import RefreshIcon from "@hugeicons-pro/core-stroke-rounded/RefreshIcon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { Dialog } from "@jaquelene/ui/dialog";
import { Item } from "@jaquelene/ui/item";
import { type SubmitEvent, useState } from "react";
import type { ChatKind } from "#bridge/chats.ts";
import { defaultInstructions } from "#bridge/compaction.ts";
import {
  compactionInstructions,
  instructionsLabels,
} from "#renderer/compaction/compaction-settings.ts";
import { useStore } from "#renderer/store.ts";

function save(kind: ChatKind, text: string | null) {
  const custom = text?.trim();
  compactionInstructions.set({
    ...compactionInstructions.get(),
    [kind]: custom && custom !== defaultInstructions[kind] ? custom : null,
  });
}

export function InstructionsItem({ kind }: { kind: ChatKind }) {
  const [open, setOpen] = useState(false);
  const custom = useStore(compactionInstructions)[kind];
  const label = instructionsLabels[kind];

  return (
    <Item.Root>
      <Item.Content>
        <Item.Label nativeLabel={false} render={<div />}>
          {label}
        </Item.Label>
        <Item.Description>{custom === null ? "Default" : "Customized"}</Item.Description>
      </Item.Content>
      <Item.Control>
        <Button onClick={() => setOpen(true)}>Edit</Button>
      </Item.Control>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Content className="w-160">
          <Dialog.Title>{`${label} summary instructions`}</Dialog.Title>
          <InstructionsForm
            kind={kind}
            initial={custom ?? defaultInstructions[kind]}
            onDone={() => setOpen(false)}
          />
        </Dialog.Content>
      </Dialog.Root>
    </Item.Root>
  );
}

interface FormProps {
  kind: ChatKind;
  initial: string;
  onDone: () => void;
}

function InstructionsForm({ kind, initial, onDone }: FormProps) {
  const [text, setText] = useState(initial);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    save(kind, text);
    onDone();
  }

  function reset() {
    save(kind, null);
    onDone();
  }

  return (
    <form onSubmit={submit}>
      <textarea
        aria-label="Instructions"
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="block h-96 w-full resize-none border-y border-edge bg-transparent px-5 py-3 outline-none"
      />
      <Dialog.Actions className="pt-2">
        <Dialog.Action type="submit">
          <HugeiconsIcon icon={Tick02Icon} />
          Save
        </Dialog.Action>
        <Dialog.Action type="button" onClick={reset}>
          <HugeiconsIcon icon={RefreshIcon} />
          Reset to default
        </Dialog.Action>
        <Dialog.Close render={<Dialog.Action />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Cancel
        </Dialog.Close>
      </Dialog.Actions>
    </form>
  );
}
