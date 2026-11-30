import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { insertLink, type Trigger } from "@jaquelene/markdown/editor";
import { getNoteUrl } from "#bridge/notes.ts";
import { TriggerMenu } from "#renderer/editor/trigger-menu.tsx";
import { createNote, getNoteName, notes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { search } from "#renderer/search.ts";
import { useStore } from "#renderer/store.ts";

export const noteLinkOpener = "@";

export function NoteLinkMenu({ trigger }: { trigger: Trigger }) {
  const openId = useOpenNoteId();
  const query = trigger.query.trim();

  const linkable = (useStore(notes) ?? [])
    .filter(({ id }) => id !== openId)
    .map((note) => ({ id: note.id, label: getNoteName(note) }));
  const exists = linkable.some(({ label }) => label.toLowerCase() === query.toLowerCase());

  const groups = [
    {
      label: "Notes",
      choices: search(linkable, query).map(({ id, label }) => ({
        id,
        label,
        icon: <HugeiconsIcon icon={Note01Icon} />,
        choose: () => trigger.replace(insertLink(label, getNoteUrl(id))),
      })),
    },
    {
      label: "New",
      choices:
        query === "" || exists
          ? []
          : [
              {
                id: "new",
                label: `Create “${query}”`,
                icon: <HugeiconsIcon icon={NoteAddIcon} />,
                skipsAutoHighlight: true,
                choose: () => trigger.replace(insertLink(query, getNoteUrl(createNote(query).id))),
              },
            ],
    },
  ];

  return <TriggerMenu trigger={trigger} groups={groups} />;
}
