import { linkOptions } from "@tanstack/react-router";
import type { RefObject } from "react";
import { SelectableList } from "#renderer/items/selectable-list.tsx";
import { deleteEntriesPrompt } from "#renderer/entries/delete-entries-dialog.tsx";
import { getEntryName } from "#bridge/entries.ts";
import { entries } from "#renderer/entries/entries.ts";
import { useOpenEntryId } from "#renderer/entries/use-open-entry-id.ts";
import { useStore } from "#renderer/store.ts";

const { compare } = new Intl.Collator(undefined, { numeric: true });

function getLink(entryId: string) {
  return linkOptions({ to: "/library/entries/$entryId", params: { entryId } });
}

interface Props {
  focusWhenEmpty: RefObject<HTMLElement | null>;
}

export function EntryList({ focusWhenEmpty }: Props) {
  const list = useStore(entries) ?? [];

  return (
    <SelectableList
      label="Entries"
      items={list
        .map((entry) => ({ id: entry.id, name: getEntryName(entry) }))
        .sort((a, b) => compare(a.name, b.name))}
      openId={useOpenEntryId()}
      getLink={getLink}
      focusWhenEmpty={focusWhenEmpty}
      deletePrompt={deleteEntriesPrompt}
    />
  );
}
