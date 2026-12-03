import { createContext } from "react";
import type { AgentAttachment } from "#bridge/agent.ts";
import type { Document, DocumentSummary } from "#bridge/documents.ts";
import type { LiveValue } from "#renderer/backend/live-value.ts";
import { librarySource } from "#renderer/documents/documents.ts";
import { useStore } from "#renderer/store.ts";

export interface DocumentSource {
  readonly key: string;
  readonly summaries: LiveValue<readonly DocumentSummary[]>;
  readonly get: (id: string, signal?: AbortSignal) => Promise<Document | null>;
  readonly save: (document: Document) => Promise<void>;
  readonly attachmentOf: (id: string) => AgentAttachment;
  readonly addFromLibrary?: (id: string) => Promise<void>;
}

export const DocumentSourceContext = createContext<DocumentSource>(librarySource);

interface LinkTarget {
  source: DocumentSource;
  summary: DocumentSummary;
}

export function findLinkTarget(
  source: DocumentSource,
  id: string,
  own = source.summaries.get(),
  library = librarySource.summaries.get(),
): LinkTarget | undefined {
  const summary = own?.find((candidate) => candidate.id === id);
  if (summary) return { source, summary };
  const librarySummary = library?.find((candidate) => candidate.id === id);
  return librarySummary && { source: librarySource, summary: librarySummary };
}

export function useLinkTarget(source: DocumentSource, id: string) {
  return findLinkTarget(source, id, useStore(source.summaries), useStore(librarySource.summaries));
}

export function useLinkableSummaries(source: DocumentSource) {
  const own = useStore(source.summaries) ?? [];
  const library = useStore(librarySource.summaries) ?? [];
  if (source === librarySource) return own;
  const ownIds = new Set(own.map(({ id }) => id));
  return [...own, ...library.filter(({ id }) => !ownIds.has(id))];
}
