import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { CommandGroup } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import { getNoteName } from "#bridge/notes.ts";
import { chats } from "#renderer/chats/chats.ts";
import type { CommandPaletteMode } from "#renderer/command-palette/command-palette-state.ts";
import { notes } from "#renderer/notes/notes.ts";
import { useOpenNewNote } from "#renderer/notes/use-open-new-note.ts";
import { search } from "#renderer/search.ts";
import { settingsSections } from "#renderer/settings/settings-sections.ts";
import { useStore } from "#renderer/store.ts";

const recentLimit = 5;

function withItems(groups: CommandGroup[]) {
  return groups.filter(({ items }) => items.length > 0);
}

export function useCommandGroups(mode: CommandPaletteMode, query: string): CommandGroup[] {
  const navigate = useNavigate();
  const openNewNote = useOpenNewNote();

  const noteCommands = (useStore(notes) ?? []).map((note) => ({
    id: note.id,
    label: getNoteName(note),
    icon: <HugeiconsIcon icon={Note01Icon} />,
    run: () => void navigate({ to: "/library/notes/$noteId", params: { noteId: note.id } }),
  }));
  const campaignCommands = (useStore(chats) ?? []).map((campaign) => ({
    id: campaign.id,
    label: campaign.title,
    icon: <HugeiconsIcon icon={CompassIcon} />,
    run: () => void navigate({ to: "/campaigns/$campaignId", params: { campaignId: campaign.id } }),
  }));
  const actions = [
    {
      id: "new-campaign",
      label: "New campaign",
      icon: <HugeiconsIcon icon={Add01Icon} />,
      run: () => void navigate({ to: "/campaigns/new" }),
    },
    {
      id: "new-note",
      label: "New note",
      icon: <HugeiconsIcon icon={NoteAddIcon} />,
      run: () => void openNewNote(),
    },
  ];
  const settings = settingsSections.flatMap(({ pages }) =>
    pages.map(({ to, label, icon }) => ({
      id: to,
      label,
      icon: <HugeiconsIcon icon={icon} />,
      run: () => void navigate({ to }),
    })),
  );

  if (mode === "create") {
    return withItems([{ items: search(actions, query) }]);
  }
  if (query === "") {
    return withItems([
      { label: "Recent notes", items: noteCommands.slice(0, recentLimit) },
      { label: "Recent campaigns", items: campaignCommands.slice(0, recentLimit) },
      { label: "Actions", items: actions },
    ]);
  }
  return withItems([
    { label: "Notes", items: search(noteCommands, query) },
    { label: "Campaigns", items: search(campaignCommands, query) },
    { label: "Actions", items: search(actions, query) },
    { label: "Settings", items: search(settings, query) },
  ]);
}
