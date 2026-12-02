import { useNavigate } from "@tanstack/react-router";
import { LinkingEntriesWarning } from "#renderer/entries/linking-entries-warning.tsx";
import { closeEntryDialog } from "#renderer/entries/entry-dialog-state.ts";
import { deleteEntries } from "#renderer/entries/entries.ts";
import { useOpenEntryId } from "#renderer/entries/use-open-entry-id.ts";
import { DeleteDialog } from "#renderer/items/delete-dialog.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";

export const deleteEntriesPrompt = createDeletePrompt("entry", "entries");

export function DeleteEntriesDialog() {
  const navigate = useNavigate();
  const openId = useOpenEntryId();

  async function deleteAndLeave(entryIds: string[]) {
    await deleteEntries(entryIds);
    closeEntryDialog();
    if (openId !== undefined && entryIds.includes(openId)) {
      await navigate({ to: "/library", replace: true });
    }
  }

  return (
    <DeleteDialog
      deletePrompt={deleteEntriesPrompt}
      onDelete={deleteAndLeave}
      renderWarning={(items) => <LinkingEntriesWarning items={items} />}
    />
  );
}
