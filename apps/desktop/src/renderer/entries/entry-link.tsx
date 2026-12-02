import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { findEntryId, getEntryName } from "#bridge/entries.ts";
import { openEntryDialog } from "#renderer/entries/entry-dialog-state.ts";
import { entries } from "#renderer/entries/entries.ts";
import { useOpenEntryId } from "#renderer/entries/use-open-entry-id.ts";
import { useStore } from "#renderer/store.ts";

const chip = "inline-flex max-w-full items-center gap-1 rounded-md bg-fill px-1.5 indent-0";

export function renderEntryLink({ url, label }: MarkdownLink, tabIndex?: number) {
  const id = findEntryId(url);
  return id && <EntryLink id={id} label={label} tabIndex={tabIndex} />;
}

export function renderEntryChip(link: MarkdownLink) {
  return renderEntryLink(link, -1);
}

interface Props {
  id: string;
  label: string;
  tabIndex: number | undefined;
}

function EntryLink({ id, label, tabIndex }: Props) {
  const navigate = useNavigate();
  const isInLibrary = useOpenEntryId() !== undefined;
  const entry = useStore(entries)?.find((candidate) => candidate.id === id);
  const icon = <HugeiconsIcon icon={Note01Icon} className="size-3.5 shrink-0 text-muted" />;

  if (!entry) {
    return (
      <span title="This entry doesn’t exist" className={`${chip} text-muted line-through`}>
        {icon}
        <span className="truncate">{label}</span>
      </span>
    );
  }

  const link = linkOptions({ to: "/library/entries/$entryId", params: { entryId: id } });

  function handleClick(event: MouseEvent<HTMLElement>) {
    if (isInLibrary && !event.metaKey) return;
    event.preventDefault();
    if (isInLibrary) {
      void navigate(link);
      return;
    }
    const { currentTarget } = event;
    const editor = currentTarget.closest<HTMLElement>("[contenteditable=true]");
    void openEntryDialog(id, () => editor ?? currentTarget);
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
      <span className="truncate">{getEntryName(entry)}</span>
    </Link>
  );
}
