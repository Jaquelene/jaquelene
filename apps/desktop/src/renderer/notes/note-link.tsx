import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { EditorLink } from "@jaquelene/markdown/editor";
import { Link } from "@tanstack/react-router";
import { findNoteId } from "#bridge/notes.ts";
import { getNoteName, notes } from "#renderer/notes/notes.ts";
import { useStore } from "#renderer/store.ts";

const chip = "inline-flex max-w-full items-center gap-1 rounded-md bg-fill px-1.5 indent-0";

export function renderNoteLink({ url, label }: EditorLink) {
  const id = findNoteId(url);
  return id && <NoteLink id={id} label={label} />;
}

function NoteLink({ id, label }: { id: string; label: string }) {
  const note = useStore(notes)?.find((candidate) => candidate.id === id);
  const icon = <HugeiconsIcon icon={Note01Icon} className="size-3.5 shrink-0 text-muted" />;

  if (!note) {
    return (
      <span title="This note doesn’t exist" className={`${chip} text-muted line-through`}>
        {icon}
        <span className="truncate">{label}</span>
      </span>
    );
  }

  return (
    <Link
      to="/library/notes/$noteId"
      params={{ noteId: id }}
      tabIndex={-1}
      draggable={false}
      className={`${chip} interactive`}
    >
      {icon}
      <span className="truncate">{getNoteName(note)}</span>
    </Link>
  );
}
