import QuillWrite01Icon from "@hugeicons-pro/core-stroke-rounded/QuillWrite01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { CommandList } from "@jaquelene/ui/command-list";
import { Dialog } from "@jaquelene/ui/dialog";
import { useState } from "react";
import type { Narrator } from "#bridge/narrators.ts";
import { SlotPicker } from "#renderer/campaigns/slot-picker.tsx";
import { NarratorDialog, type NarratorRequest } from "#renderer/narrators/narrator-dialog.tsx";
import { narrators } from "#renderer/narrators/narrators.ts";
import { search } from "#renderer/search.ts";
import { useStore } from "#renderer/store.ts";

interface Props {
  label: string;
  selectedId: string | null;
  onSelect: (narratorId: string | null) => void;
}

export function NarratorPicker({ label, selectedId, onSelect }: Props) {
  const allNarrators = useStore(narrators) ?? [];
  const selected = allNarrators.find(({ id }) => id === selectedId);
  const [dialog] = useState(() => Dialog.createHandle<NarratorRequest>());

  return (
    <>
      <SlotPicker
        label={label}
        selected={selected}
        hasOptions={allNarrators.length > 0}
        renderOptions={(choose) => <NarratorOptions narrators={allNarrators} onSelect={choose} />}
        onEdit={(_, finalFocus) => {
          if (selected) dialog.openWithPayload({ narrator: selected, finalFocus });
        }}
        onNew={(finalFocus) =>
          dialog.openWithPayload({
            narrator: { id: crypto.randomUUID(), name: "", instructions: "" },
            finalFocus,
            onSave: onSelect,
          })
        }
        onSelect={onSelect}
      />
      <NarratorDialog handle={dialog} />
    </>
  );
}

interface OptionsProps {
  narrators: readonly Narrator[];
  onSelect: (narratorId: string) => void;
}

function NarratorOptions({ narrators: options, onSelect }: OptionsProps) {
  const [query, setQuery] = useState("");
  const commands = options.map(({ id, name }) => ({
    id,
    label: name,
    icon: <HugeiconsIcon icon={QuillWrite01Icon} />,
    run: () => onSelect(id),
  }));

  return (
    <CommandList
      placeholder="Choose a narrator…"
      emptyMessage="No results"
      query={query}
      onQueryChange={setQuery}
      groups={[{ items: search(commands, query.trim()) }]}
      onChoose={(command) => command.run()}
    />
  );
}
