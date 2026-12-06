import { useEffect, useState } from "react";
import type { FileKind } from "#bridge/file-kinds.ts";
import type { FilePage, FileQuery, Filter, Sorting } from "#bridge/file-query.ts";
import { watchBackend } from "#renderer/backend/client.ts";
import { StoreFailure } from "#renderer/store.ts";

const pageSize = 200;

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

type Request = Omit<FileQuery, "today">;

const requestKeys = ["folderId", "kind", "text", "filter", "sorting"] as const;

interface Options {
  folderId: string | null;
  kind?: FileKind | null;
  text?: string;
  filter: Filter;
  sorting: Sorting;
  reveal: string | undefined;
  isActive?: boolean;
}

export function useFilePage({
  folderId,
  kind = null,
  text = "",
  filter,
  sorting,
  reveal,
  isActive = true,
}: Options) {
  const request: Request = { folderId, kind, text, filter, sorting };
  const [today] = useState(startOfToday);
  const [paging, setPaging] = useState({ request, limit: pageSize });
  const limit = isSameRequest(paging.request) ? paging.limit : pageSize;
  const [result, setResult] = useState<{ request: Request; limit: number; page: FilePage }>();
  const isCurrent = result !== undefined && isSameRequest(result.request) && result.limit === limit;
  const [failure, setFailure] = useState<StoreFailure>();

  const query: FileQuery = { ...request, today };

  function isSameRequest(other: Request) {
    return requestKeys.every((key) => other[key] === request[key]);
  }

  useEffect(() => {
    if (!isActive) return;
    const watched = { folderId, kind, text, filter, sorting };
    return watchBackend(
      (backend) =>
        backend.WatchFilePage({ query: { ...watched, today }, limit, reveal: reveal ?? null }),
      (page) => setResult({ request: watched, limit, page }),
      () => setFailure(new StoreFailure(() => setFailure(undefined))),
    );
  }, [folderId, kind, text, filter, sorting, today, limit, reveal, isActive]);

  if (failure) throw failure;

  function loadMore() {
    if (!isCurrent || result.page.entries.length >= result.page.total) return;
    setPaging({ request, limit: result.page.entries.length + pageSize });
  }

  return { page: result?.page, query, loadMore };
}
