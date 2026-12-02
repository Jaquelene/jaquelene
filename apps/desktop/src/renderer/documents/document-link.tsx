import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { findDocumentId, getDocumentName } from "#bridge/documents.ts";
import { openDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { useStore } from "#renderer/store.ts";

const chip = "inline-flex max-w-full items-center gap-1 rounded-md bg-fill px-1.5 indent-0";

export function renderDocumentLink({ url, label }: MarkdownLink, tabIndex?: number) {
  const id = findDocumentId(url);
  return id && <DocumentLink id={id} label={label} tabIndex={tabIndex} />;
}

export function renderDocumentChip(link: MarkdownLink) {
  return renderDocumentLink(link, -1);
}

interface Props {
  id: string;
  label: string;
  tabIndex: number | undefined;
}

function DocumentLink({ id, label, tabIndex }: Props) {
  const navigate = useNavigate();
  const isInLibrary = useOpenDocumentId() !== undefined;
  const document = useStore(documents)?.find((candidate) => candidate.id === id);
  const icon = <HugeiconsIcon icon={Note01Icon} className="size-3.5 shrink-0 text-muted" />;

  if (!document) {
    return (
      <span title="This document doesn’t exist" className={`${chip} text-muted line-through`}>
        {icon}
        <span className="truncate">{label}</span>
      </span>
    );
  }

  const link = linkOptions({ to: "/library/documents/$documentId", params: { documentId: id } });

  function handleClick(event: MouseEvent<HTMLElement>) {
    if (isInLibrary && !event.metaKey) return;
    event.preventDefault();
    if (isInLibrary) {
      void navigate(link);
      return;
    }
    const { currentTarget } = event;
    const editor = currentTarget.closest<HTMLElement>("[contenteditable=true]");
    void openDocumentDialog(id, () => editor ?? currentTarget);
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
      <span className="truncate">{getDocumentName(document)}</span>
    </Link>
  );
}
