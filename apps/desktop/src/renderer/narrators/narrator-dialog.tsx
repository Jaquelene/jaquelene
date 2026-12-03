import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Delete02Icon from "@hugeicons-pro/core-stroke-rounded/Delete02Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { HoldButton } from "@jaquelene/ui/hold-button";
import { type SubmitEvent, useState } from "react";
import type { Narrator } from "#bridge/narrators.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { deleteNarrator, narrators, saveNarrator } from "#renderer/narrators/narrators.ts";

export interface NarratorRequest {
  narrator: Narrator;
  finalFocus: FinalFocus;
  onSave?: (narratorId: string) => void;
}

type NarratorDialogHandle = ReturnType<typeof Dialog.createHandle<NarratorRequest>>;

export function NarratorDialog({ handle }: { handle: NarratorDialogHandle }) {
  return (
    <Dialog.Root handle={handle}>
      {({ payload: request }) =>
        request && (
          <Dialog.Content className="w-160" finalFocus={request.finalFocus}>
            <NarratorForm key={request.narrator.id} {...request} onDone={() => handle.close()} />
          </Dialog.Content>
        )
      }
    </Dialog.Root>
  );
}

function NarratorForm({ narrator, onSave, onDone }: NarratorRequest & { onDone: () => void }) {
  const [isNew] = useState(() => !narrators.get()?.some(({ id }) => id === narrator.id));
  const [name, setName] = useState(narrator.name);
  const [instructions, setInstructions] = useState(narrator.instructions);
  const trimmedName = name.trim();

  function submit(event: SubmitEvent) {
    event.preventDefault();
    saveNarrator({ id: narrator.id, name: trimmedName, instructions: instructions.trim() });
    onSave?.(narrator.id);
    onDone();
  }

  return (
    <form onSubmit={submit}>
      <Dialog.Title>{isNew ? "New narrator" : "Edit narrator"}</Dialog.Title>
      <Dialog.Description>
        Every campaign with this narrator follows its instructions from the next message.
      </Dialog.Description>
      <Dialog.Field>
        <Dialog.Input aria-label="Name" placeholder="Name" value={name} onValueChange={setName} />
      </Dialog.Field>
      <textarea
        aria-label="Instructions"
        placeholder="How the story should be told…"
        value={instructions}
        onChange={(event) => setInstructions(event.target.value)}
        className="block h-96 w-full resize-none border-y border-edge bg-transparent px-5 py-3 outline-none"
      />
      <Dialog.Actions className="pt-2">
        <Dialog.Action type="submit" disabled={trimmedName === ""}>
          <HugeiconsIcon icon={Tick02Icon} />
          Save
        </Dialog.Action>
        {!isNew && (
          <Dialog.Close
            render={<Dialog.Action render={<HoldButton />} className="text-danger" />}
            onClick={() => deleteNarrator(narrator.id)}
          >
            <HugeiconsIcon icon={Delete02Icon} />
            Hold to delete
          </Dialog.Close>
        )}
        <Dialog.Close render={<Dialog.Action />}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
          Cancel
        </Dialog.Close>
      </Dialog.Actions>
    </form>
  );
}
