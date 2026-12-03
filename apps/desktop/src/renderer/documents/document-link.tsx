import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { Link, useNavigate } from "@tanstack/react-router";
import { type MouseEvent, useContext } from "react";
import { findDocumentId, getDocumentName } from "#bridge/documents.ts";
import { openDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import {
  type DocumentSource,
  DocumentSourceContext,
  findLinkTarget,
  useLinkTarget,
} from "#renderer/documents/document-source.ts";
import { documentLink, librarySource } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";

const chip = "inline-flex max-w-full items-center gap-1 rounded-md bg-fill px-1.5 indent-0";

function useDocument(id: string) {
  return useLinkTarget(useContext(DocumentSourceContext), id);
}

export function useFollowDocumentLink(ownSource?: DocumentSource) {
  const navigate = useNavigate();
  const contextSource = useContext(DocumentSourceContext);
  const source = ownSource ?? contextSource;
  const isInLibrary = useOpenDocumentId() !== undefined;

  return ({ url }: MarkdownLink, finalFocus: HTMLElement) => {
    const id = findDocumentId(url);
    const target = id && findLinkTarget(source, id);
    if (!target) return;
    if (isInLibrary && target.source === librarySource)
      void navigate(documentLink(target.summary.id));
    else void openDocumentDialog(target.source, target.summary.id, () => finalFocus);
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
  const target = useDocument(id);
  if (!target) return <MissingDocumentChip label={label} />;
  return (
    <span className={chip}>
      <ChipContent name={getDocumentName(target.summary)} />
    </span>
  );
}

function DocumentLink({ id, link }: { id: string; link: MarkdownLink }) {
  const target = useDocument(id);
  const followDocumentLink = useFollowDocumentLink();
  if (!target) return <MissingDocumentChip label={link.label} />;

  const content = <ChipContent name={getDocumentName(target.summary)} />;
  const className = `${chip} interactive cursor-pointer text-inherit no-underline`;
  function follow(event: MouseEvent<HTMLElement>) {
    event.preventDefault();
    followDocumentLink(link, event.currentTarget);
  }

  if (target.source !== librarySource) {
    return (
      <button type="button" onClick={follow} className={className}>
        {content}
      </button>
    );
  }
  return (
    <Link {...documentLink(id)} draggable={false} onClick={follow} className={className}>
      {content}
    </Link>
  );
}
