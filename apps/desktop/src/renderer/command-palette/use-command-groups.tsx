import BubbleChatAddIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatAddIcon";
import BubbleChatIcon from "@hugeicons-pro/core-stroke-rounded/BubbleChatIcon";
import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Command, CommandGroup } from "@jaquelene/ui/command-list";
import { useNavigate } from "@tanstack/react-router";
import { matchSorter, rankings } from "match-sorter";
import { chats } from "#renderer/chats/chats.ts";
import { getNoteName, notes } from "#renderer/notes/notes.ts";
import { useCreateNote } from "#renderer/notes/use-create-note.ts";
import { settingsSections } from "#renderer/settings/settings-sections.ts";
import { useStore } from "#renderer/store.ts";

const recentLimit = 5;
const resultLimit = 50;

function search(commands: readonly Command[], query: string) {
  return matchSorter(commands, query, {
    keys: ["label"],
    threshold: rankings.CONTAINS,
    baseSort: () => 0,
  }).slice(0, resultLimit);
}

export function useCommandGroups(query: string): CommandGroup[] {
  const navigate = useNavigate();
  const createNote = useCreateNote();

  const noteCommands = (useStore(notes) ?? []).map((note) => ({
    id: note.id,
    label: getNoteName(note),
    icon: <HugeiconsIcon icon={Note01Icon} />,
    run: () => void navigate({ to: "/library/notes/$noteId", params: { noteId: note.id } }),
  }));
  const chatCommands = (useStore(chats) ?? []).map((chat) => ({
    id: chat.id,
    label: chat.title,
    icon: <HugeiconsIcon icon={BubbleChatIcon} />,
    run: () => void navigate({ to: "/chats/$chatId", params: { chatId: chat.id } }),
  }));
  const actions = [
    {
      id: "new-chat",
      label: "New chat",
      icon: <HugeiconsIcon icon={BubbleChatAddIcon} />,
      run: () => void navigate({ to: "/" }),
    },
    {
      id: "new-note",
      label: "New note",
      icon: <HugeiconsIcon icon={NoteAddIcon} />,
      run: () => void createNote(),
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

  const groups =
    query === ""
      ? [
          { label: "Recent notes", items: noteCommands.slice(0, recentLimit) },
          { label: "Recent chats", items: chatCommands.slice(0, recentLimit) },
          { label: "Actions", items: actions },
        ]
      : [
          { label: "Notes", items: search(noteCommands, query) },
          { label: "Chats", items: search(chatCommands, query) },
          { label: "Actions", items: search(actions, query) },
          { label: "Settings", items: search(settings, query) },
        ];
  return groups.filter(({ items }) => items.length > 0);
}
