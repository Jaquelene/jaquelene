import { useEffect, useState } from "react";
import type { FilePage, Filter, Sorting } from "#bridge/file-query.ts";
import { watchBackend } from "#renderer/backend/client.ts";
import { StoreFailure } from "#renderer/store.ts";

const pageSize = 200;

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

interface Request {
  folderId: string | null;
  filter: Filter;
  sorting: Sorting;
}

export function useFilePage({
  folderId,
  filter,
  sorting,
  reveal,
  isActive = true,
}: Request & { reveal: string | undefined; isActive?: boolean }) {
  const [today] = useState(startOfToday);
  const [paging, setPaging] = useState({ folderId, filter, sorting, limit: pageSize });
  const limit = isSameQuery(paging) ? paging.limit : pageSize;
  const [result, setResult] = useState<Request & { limit: number; page: FilePage }>();
  const isCurrent = result !== undefined && isSameQuery(result) && result.limit === limit;
  const [failure, setFailure] = useState<StoreFailure>();

  const query = { folderId, filter, sorting, today };

  function isSameQuery(other: Request) {
    return other.folderId === folderId && other.filter === filter && other.sorting === sorting;
  }

  useEffect(() => {
    if (!isActive) return;
    return watchBackend(
      (backend) =>
        backend.WatchFilePage({
          query: { folderId, filter, sorting, today },
          limit,
          reveal: reveal ?? null,
        }),
      (page) => setResult({ folderId, filter, sorting, limit, page }),
      () => setFailure(new StoreFailure(() => setFailure(undefined))),
    );
  }, [folderId, filter, sorting, today, limit, reveal, isActive]);

  if (failure) throw failure;

  function loadMore() {
    if (!isCurrent || result.page.entries.length >= result.page.total) return;
    setPaging({ folderId, filter, sorting, limit: result.page.entries.length + pageSize });
  }

  return { page: result?.page, query, loadMore };
}
