import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import { findNoteId, getNoteName } from "#bridge/notes.ts";
import { openNoteDialog } from "#renderer/notes/note-dialog-state.ts";
import { notes } from "#renderer/notes/notes.ts";
import { useOpenNoteId } from "#renderer/notes/use-open-note-id.ts";
import { useStore } from "#renderer/store.ts";

const chip = "inline-flex max-w-full items-center gap-1 rounded-md bg-fill px-1.5 indent-0";

function getNoteRoute(noteId: string) {
  return linkOptions({ to: "/library/notes/$noteId", params: { noteId } });
}

function useNote(id: string) {
  return useStore(notes)?.find((note) => note.id === id);
}

export function useFollowNoteLink() {
  const navigate = useNavigate();
  const isInLibrary = useOpenNoteId() !== undefined;

  return ({ url }: MarkdownLink, finalFocus: HTMLElement) => {
    const id = findNoteId(url);
    if (!id || !notes.get()?.some((note) => note.id === id)) return;
    if (isInLibrary) void navigate(getNoteRoute(id));
    else void openNoteDialog(id, () => finalFocus);
  };
}

export function renderNoteLink(link: MarkdownLink) {
  const id = findNoteId(link.url);
  return id && <NoteLink id={id} link={link} />;
}

export function renderNoteChip({ url, label }: MarkdownLink) {
  const id = findNoteId(url);
  return id && <NoteChip id={id} label={label} />;
}

function ChipContent({ name }: { name: string }) {
  return (
    <>
      <HugeiconsIcon icon={Note01Icon} className="size-3.5 shrink-0 text-muted" />
      <span className="truncate">{name}</span>
    </>
  );
}

function MissingNoteChip({ label }: { label: string }) {
  return (
    <span title="This note doesn’t exist" className={`${chip} text-muted line-through`}>
      <ChipContent name={label} />
    </span>
  );
}

function NoteChip({ id, label }: { id: string; label: string }) {
  const note = useNote(id);
  if (!note) return <MissingNoteChip label={label} />;
  return (
    <span className={chip}>
      <ChipContent name={getNoteName(note)} />
    </span>
  );
}

function NoteLink({ id, link }: { id: string; link: MarkdownLink }) {
  const note = useNote(id);
  const followNoteLink = useFollowNoteLink();
  if (!note) return <MissingNoteChip label={link.label} />;

  return (
    <Link
      {...getNoteRoute(id)}
      draggable={false}
      onClick={(event) => {
        event.preventDefault();
        followNoteLink(link, event.currentTarget);
      }}
      className={`${chip} interactive text-inherit no-underline`}
    >
      <ChipContent name={getNoteName(note)} />
    </Link>
  );
}
