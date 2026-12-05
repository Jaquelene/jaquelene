import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { Chip } from "@jaquelene/ui/chip";
import { Link, useNavigate } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { getDocumentName } from "#bridge/documents.ts";
import { findFileId } from "#bridge/files.ts";
import { openDocumentDialog } from "#renderer/documents/document-dialog-state.ts";
import { documents, useDocumentSummary } from "#renderer/documents/documents.ts";
import { useOpenDocumentId } from "#renderer/documents/use-open-document-id.ts";
import { fileLink } from "#renderer/files/files.ts";

const documentIcon = <HugeiconsIcon icon={FileTextIcon} />;

export function useFollowDocumentLink() {
  const navigate = useNavigate();
  const isOnDocumentPage = useOpenDocumentId() !== undefined;

  return ({ url }: MarkdownLink, finalFocus: HTMLElement) => {
    const id = findFileId(url);
    if (!id || !documents.get()?.some((summary) => summary.id === id)) return;
    if (isOnDocumentPage) void navigate(fileLink(id));
    else void openDocumentDialog(id, () => finalFocus);
  };
}

export function renderDocumentLink(link: MarkdownLink) {
  const id = findFileId(link.url);
  return id && <DocumentLink id={id} link={link} />;
}

export function renderDocumentChip({ url, label }: MarkdownLink) {
  const id = findFileId(url);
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
  const summary = useDocumentSummary(id);
  if (!summary) return <MissingDocumentChip label={label} />;
  return <Chip icon={documentIcon} label={getDocumentName(summary)} />;
}

function DocumentLink({ id, link }: { id: string; link: MarkdownLink }) {
  const summary = useDocumentSummary(id);
  const followDocumentLink = useFollowDocumentLink();
  if (!summary) return <MissingDocumentChip label={link.label} />;

  function follow(event: MouseEvent<HTMLElement>) {
    event.preventDefault();
    followDocumentLink(link, event.currentTarget);
  }

  return (
    <Chip
      icon={documentIcon}
      label={getDocumentName(summary)}
      className="interactive cursor-pointer text-inherit no-underline"
      render={<Link {...fileLink(id)} onClick={follow} />}
    />
  );
}
