import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { insertLink, type Trigger } from "@jaquelene/markdown/editor";
import { useContext, useState } from "react";
import { defaultEntryName, getEntryName, getEntryUrl } from "#bridge/entries.ts";
import { type Choice, TriggerMenu } from "#renderer/editor/trigger-menu.tsx";
import { EditingEntryId } from "#renderer/entries/editing-entry-id.ts";
import { createEntry, entries } from "#renderer/entries/entries.ts";
import { search } from "#renderer/search.ts";
import { useStore } from "#renderer/store.ts";

export function EntryLinkMenu({ trigger }: { trigger: Trigger }) {
  const [isNaming, setIsNaming] = useState(false);
  const editingId = useContext(EditingEntryId);
  const allEntries = useStore(entries) ?? [];
  const query = trigger.query.trim();

  if (isNaming) {
    const name = query || defaultEntryName;
    const create: Choice = {
      id: "create",
      label: `Create “${name}”`,
      icon: <HugeiconsIcon icon={NoteAddIcon} />,
      choose: () => trigger.replace(insertLink(name, getEntryUrl(createEntry(query)))),
    };
    return (
      <TriggerMenu
        trigger={trigger}
        groups={[{ label: "Name the new entry", choices: [create] }]}
      />
    );
  }

  const linkable = allEntries
    .filter(({ id }) => id !== editingId)
    .map((entry) => ({ id: entry.id, label: getEntryName(entry) }));
  const matches = search(linkable, query).map(({ id, label }) => ({
    id,
    label,
    icon: <HugeiconsIcon icon={Note01Icon} />,
    choose: () => trigger.replace(insertLink(label, getEntryUrl(id))),
  }));

  const newEntry: Choice = {
    id: "new",
    label: "New entry…",
    icon: <HugeiconsIcon icon={NoteAddIcon} />,
    isFallback: true,
    choose: () => setIsNaming(true),
  };

  return (
    <TriggerMenu
      trigger={trigger}
      groups={[{ label: "Entries", choices: [...matches, newEntry] }]}
    />
  );
}
