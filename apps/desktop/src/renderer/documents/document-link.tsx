import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { Link, linkOptions, useNavigate } from "@tanstack/react-router";
import { findDocumentId, getDocumentName } from "#bridge/documents.ts";
import { openDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { documents } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { useStore } from "#renderer/store.ts";

const chip = "inline-flex max-w-full items-center gap-1 rounded-md bg-fill px-1.5 indent-0";

function getDocumentRoute(documentId: string) {
  return linkOptions({ to: "/library/documents/$documentId", params: { documentId } });
}

function useDocument(id: string) {
  return useStore(documents)?.find((document) => document.id === id);
}

export function useFollowDocumentLink() {
  const navigate = useNavigate();
  const isInLibrary = useOpenDocumentId() !== undefined;

  return ({ url }: MarkdownLink, finalFocus: HTMLElement) => {
    const id = findDocumentId(url);
    if (!id || !documents.get()?.some((document) => document.id === id)) return;
    if (isInLibrary) void navigate(getDocumentRoute(id));
    else void openDocumentDialog(id, () => finalFocus);
  };
}

export function renderDocumentLink(link: MarkdownLink) {
  const id = findDocumentId(link.url);
  return id && <DocumentLink id={id} link={link} />;
}

export function renderDocumentChip({ url, label }: MarkdownLink) {
  const id = findDocumentId(url);
  return id && <DocumentChip id={id} label={label} />;
}

function ChipContent({ name }: { name: string }) {
  return (
    <>
      <HugeiconsIcon icon={FileTextIcon} className="size-3.5 shrink-0 text-muted" />
      <span className="truncate">{name}</span>
    </>
  );
}

function MissingDocumentChip({ label }: { label: string }) {
  return (
    <span title="This document doesn’t exist" className={`${chip} text-muted line-through`}>
      <ChipContent name={label} />
    </span>
  );
}

function DocumentChip({ id, label }: { id: string; label: string }) {
  const document = useDocument(id);
  if (!document) return <MissingDocumentChip label={label} />;
  return (
    <span className={chip}>
      <ChipContent name={getDocumentName(document)} />
    </span>
  );
}

function DocumentLink({ id, link }: { id: string; link: MarkdownLink }) {
  const document = useDocument(id);
  const followDocumentLink = useFollowDocumentLink();
  if (!document) return <MissingDocumentChip label={link.label} />;

  return (
    <Link
      {...getDocumentRoute(id)}
      draggable={false}
      onClick={(event) => {
        event.preventDefault();
        followDocumentLink(link, event.currentTarget);
      }}
      className={`${chip} interactive text-inherit no-underline`}
    >
      <ChipContent name={getDocumentName(document)} />
    </Link>
  );
}
