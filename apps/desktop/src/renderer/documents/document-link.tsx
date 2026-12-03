import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MarkdownLink } from "@jaquelene/markdown";
import { Chip } from "@jaquelene/ui/chip";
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

const documentIcon = <HugeiconsIcon icon={FileTextIcon} />;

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
  return <Chip icon={documentIcon} label={getDocumentName(target.summary)} />;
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
      label={getDocumentName(target.summary)}
      className="interactive cursor-pointer text-inherit no-underline"
      render={
        target.source === librarySource ? (
          <Link {...documentLink(id)} draggable={false} onClick={follow} />
        ) : (
          <button type="button" onClick={follow} />
        )
      }
    />
  );
}
