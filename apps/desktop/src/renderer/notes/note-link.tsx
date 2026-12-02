import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { isCommandKey } from "@jaquelene/ui/keyboard";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { findNoteId, getNoteName } from "#bridge/notes.ts";
import { openNoteDialog } from "#renderer/notes/note-dialog-state.ts";
import { notes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { useStore } from "#renderer/store.ts";

const chip = "inline-flex max-w-full items-center gap-1 rounded-md bg-fill px-1.5 indent-0";

export function renderNoteLink({ url, label }: MarkdownLink, tabIndex?: number) {
  const id = findNoteId(url);
  return id && <NoteLink id={id} label={label} tabIndex={tabIndex} />;
}

export function renderNoteChip(link: MarkdownLink) {
  return renderNoteLink(link, -1);
}

interface Props {
  id: string;
  label: string;
  tabIndex: number | undefined;
}

function NoteLink({ id, label, tabIndex }: Props) {
  const navigate = useNavigate();
  const isInLibrary = useOpenNoteId() !== undefined;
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

  const link = linkOptions({ to: "/library/notes/$noteId", params: { noteId: id } });

  function handleClick(event: MouseEvent<HTMLElement>) {
    if (isInLibrary && !isCommandKey(event)) return;
    event.preventDefault();
    if (isInLibrary) {
      void navigate(link);
      return;
    }
    const { currentTarget } = event;
    const editor = currentTarget.closest<HTMLElement>("[contenteditable=true]");
    void openNoteDialog(id, () => editor ?? currentTarget);
  }

  return (
    <Link
      {...link}
      tabIndex={tabIndex}
      draggable={false}
      onClick={handleClick}
      className={`${chip} interactive text-inherit no-underline`}
    >
      {icon}
      <span className="truncate">{getNoteName(note)}</span>
    </Link>
  );
}
