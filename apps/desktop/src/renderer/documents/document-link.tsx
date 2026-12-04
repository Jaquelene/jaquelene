import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { Chip } from "@jaquelene/ui/chip";
import { Link, useNavigate } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { findDocumentId, getDocumentName } from "#bridge/documents.ts";
import { openDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { documentLink, documents } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { useStoreSelection } from "#renderer/store.ts";

const documentIcon = <HugeiconsIcon icon={FileTextIcon} />;

function useDocument(id: string) {
  return useStoreSelection(documents, (summaries) =>
    summaries?.find((summary) => summary.id === id),
  );
}

export function useFollowDocumentLink() {
  const navigate = useNavigate();
  const isInLibrary = useOpenDocumentId() !== undefined;

  return ({ url }: MarkdownLink, finalFocus: HTMLElement) => {
    const id = findDocumentId(url);
    if (!id || !documents.get()?.some((summary) => summary.id === id)) return;
    if (isInLibrary) void navigate(documentLink(id));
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

function MissingDocumentChip({ label }: { label: string }) {
  return (
    <Chip
      icon={documentIcon}
      label={label}
      title="This document doesn’t exist"
      className="text-muted line-through"
    />
  );
}

function DocumentChip({ id, label }: { id: string; label: string }) {
  const target = useDocument(id);
  if (!target) return <MissingDocumentChip label={label} />;
  return <Chip icon={documentIcon} label={getDocumentName(target)} />;
}

function DocumentLink({ id, link }: { id: string; link: MarkdownLink }) {
  const target = useDocument(id);
  const followDocumentLink = useFollowDocumentLink();
  if (!target) return <MissingDocumentChip label={link.label} />;

  function follow(event: MouseEvent<HTMLElement>) {
    event.preventDefault();
    followDocumentLink(link, event.currentTarget);
  }

  return (
    <Chip
      icon={documentIcon}
      label={getDocumentName(target)}
      className="interactive cursor-pointer text-inherit no-underline"
      render={<Link {...documentLink(id)} onClick={follow} />}
    />
  );
}
