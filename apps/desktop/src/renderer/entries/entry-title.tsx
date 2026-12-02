import { ItemTitle } from "#renderer/items/item-title.tsx";
import { deleteEntriesPrompt } from "#renderer/entries/delete-entries-dialog.tsx";
import { defaultEntryName, getEntryName } from "#bridge/entries.ts";
import { entries } from "#renderer/entries/entries.ts";
import { useOpenEntryId } from "#renderer/entries/use-open-entry-id.ts";
import { useStore } from "#renderer/store.ts";

export function EntryTitle() {
  const openId = useOpenEntryId();
  const entry = useStore(entries)?.find(({ id }) => id === openId);
  if (!entry) return defaultEntryName;
  return <ItemTitle id={entry.id} name={getEntryName(entry)} deletePrompt={deleteEntriesPrompt} />;
}
