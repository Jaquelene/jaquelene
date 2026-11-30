import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { CommandList } from "@jaquelene/ui/command-list";
import { Dialog } from "@jaquelene/ui/dialog";
import { useState } from "react";
import { getNoteName, type NoteSummary } from "#bridge/notes.ts";
import { search } from "#renderer/search.ts";

interface Props {
  label: string;
  icon: IconSvgElement;
  notes: readonly NoteSummary[];
  usedIds: ReadonlySet<string | null>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export function NotePicker({ label, icon, selectedId, ...options }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = options.notes.find(({ id }) => id === selectedId);

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Trigger render={<Dialog.Action />}>
        <HugeiconsIcon icon={icon} />
        <span className="shrink-0">{label}</span>
        <span className="ml-auto truncate text-muted">
          {selected ? getNoteName(selected) : "None"}
        </span>
      </Dialog.Trigger>
      <Dialog.Content aria-label={label} className="w-160">
        <NoteOptions {...options} label={label} onClose={() => setIsOpen(false)} />
      </Dialog.Content>
    </Dialog.Root>
  );
}

interface NoteOptionsProps extends Omit<Props, "icon" | "selectedId"> {
  onClose: () => void;
}

function NoteOptions({ label, notes, usedIds, onSelect, onClose }: NoteOptionsProps) {
  const [query, setQuery] = useState("");
  const commands = notes.map((note) => ({
    id: note.id,
    label: getNoteName(note),
    icon: <HugeiconsIcon icon={Note01Icon} />,
    run: () => onSelect(note.id),
  }));
  const none = {
    id: "none",
    label: "None",
    icon: <HugeiconsIcon icon={Cancel01Icon} />,
    run: () => onSelect(null),
  };
  const groups = [
    { label: "Used before", items: commands.filter(({ id }) => usedIds.has(id)) },
    { label: "Notes", items: commands.filter(({ id }) => !usedIds.has(id)) },
    { label: "Other", items: [none] },
  ].map(({ label: groupLabel, items }) => ({
    label: groupLabel,
    items: search(items, query.trim()),
  }));

  return (
    <CommandList
      placeholder={`Choose a note for ${label.toLowerCase()}…`}
      emptyMessage="No results"
      query={query}
      onQueryChange={setQuery}
      groups={groups.filter(({ items }) => items.length > 0)}
      onChoose={(command) => {
        command.run();
        onClose();
      }}
    />
  );
}
