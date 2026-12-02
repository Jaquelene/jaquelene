import ArrowLeft02Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft02Icon";
import BookOpen01Icon from "@hugeicons-pro/core-stroke-rounded/BookOpen01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Dialog } from "@jaquelene/ui/dialog";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { getEntryName } from "#bridge/entries.ts";
import type { FinalFocus } from "#renderer/final-focus.ts";
import { ItemTitle } from "#renderer/items/item-title.tsx";
import { deleteEntriesPrompt } from "#renderer/entries/delete-entries-dialog.tsx";
import {
  closeEntryDialog,
  entryDialog,
  openEntryDialog,
} from "#renderer/entries/entry-dialog-state.ts";
import { EntryDetails } from "#renderer/entries/entry-details.tsx";
import { EntryEditor } from "#renderer/entries/entry-editor.tsx";
import { entries, type OpenEntry } from "#renderer/entries/entries.ts";
import { SidePanelPopover } from "#renderer/side-panel/side-panel-popover.tsx";
import { useStore } from "#renderer/store.ts";

export function EntryDialog() {
  const router = useRouter();
  const { isOpen, trail, finalFocus } = useStore(entryDialog);
  const openEntry = trail.at(-1);

  useEffect(() => router.subscribe("onBeforeNavigate", closeEntryDialog), [router]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && closeEntryDialog()}>
      {openEntry && (
        <EntryDialogContent
          openEntry={openEntry}
          previousId={trail.at(-2)?.get().id}
          finalFocus={finalFocus}
        />
      )}
    </Dialog.Root>
  );
}

interface ContentProps {
  openEntry: OpenEntry;
  previousId: string | undefined;
  finalFocus: FinalFocus;
}

function EntryDialogContent({ openEntry, previousId, finalFocus }: ContentProps) {
  const navigate = useNavigate();
  const entry = useStore(openEntry);
  const name = getEntryName(entry);
  const isCreated = useStore(entries)?.some(({ id }) => id === entry.id);

  return (
    <Dialog.Content
      aria-label={name}
      initialFocus={false}
      finalFocus={finalFocus}
      className="grid h-180 max-h-full w-190 grid-rows-[auto_minmax(0,1fr)]"
    >
      <header className="flex h-12 items-center gap-1 px-3">
        {previousId !== undefined && (
          <TooltipButton label="Back" onClick={() => void openEntryDialog(previousId)}>
            <HugeiconsIcon icon={ArrowLeft02Icon} />
          </TooltipButton>
        )}
        <div className="mr-auto min-w-0 pl-1 font-medium">
          {isCreated ? (
            <ItemTitle id={entry.id} name={name} deletePrompt={deleteEntriesPrompt} />
          ) : (
            <span className="block truncate">{name}</span>
          )}
        </div>
        <SidePanelPopover label="Entry details">
          <EntryDetails openEntry={openEntry} />
        </SidePanelPopover>
        {isCreated && (
          <TooltipButton
            label="Open in Library"
            onClick={() =>
              void navigate({ to: "/library/entries/$entryId", params: { entryId: entry.id } })
            }
          >
            <HugeiconsIcon icon={BookOpen01Icon} />
          </TooltipButton>
        )}
        <TooltipButton label="Close" onClick={closeEntryDialog}>
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      </header>
      <EntryEditor
        key={entry.id}
        openEntry={openEntry}
        autoFocus={entry.name === "" ? "name" : "text"}
      />
    </Dialog.Content>
  );
}
