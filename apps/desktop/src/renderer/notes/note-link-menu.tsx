import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import NoteAddIcon from "@hugeicons-pro/core-stroke-rounded/NoteAddIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { insertLink, type Trigger } from "@jaquelene/markdown/editor";
import { useState } from "react";
import { getNoteUrl } from "#bridge/notes.ts";
import { type Choice, TriggerMenu } from "#renderer/editor/trigger-menu.tsx";
import { createNote, defaultNoteName, getNoteName, notes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { search } from "#renderer/search.ts";
import { useStore } from "#renderer/store.ts";

export const noteLinkOpener = "@";

export function NoteLinkMenu({ trigger }: { trigger: Trigger }) {
  const [isNaming, setIsNaming] = useState(false);
  const openId = useOpenNoteId();
  const allNotes = useStore(notes) ?? [];
  const query = trigger.query.trim();

  if (isNaming) {
    const name = query || defaultNoteName;
    const create: Choice = {
      id: "create",
      label: `Create “${name}”`,
      icon: <HugeiconsIcon icon={NoteAddIcon} />,
      choose: () => trigger.replace(insertLink(name, getNoteUrl(createNote(query).id))),
    };
    return (
      <TriggerMenu trigger={trigger} groups={[{ label: "Name the new note", choices: [create] }]} />
    );
  }

  const linkable = allNotes
    .filter(({ id }) => id !== openId)
    .map((note) => ({ id: note.id, label: getNoteName(note) }));
  const choices = search(linkable, query).map(({ id, label }): Choice => ({
    id,
    label,
    icon: <HugeiconsIcon icon={Note01Icon} />,
    choose: () => trigger.replace(insertLink(label, getNoteUrl(id))),
  }));

  if (choices.length > 0 || !/\s/.test(trigger.query)) {
    choices.push({
      id: "new",
      label: "New note…",
      icon: <HugeiconsIcon icon={NoteAddIcon} />,
      choose: () => setIsNaming(true),
    });
  }

  return <TriggerMenu trigger={trigger} groups={[{ label: "Notes", choices }]} />;
}
