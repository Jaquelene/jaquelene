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
  filter: Filter;
  sorting: Sorting;
}

export function useFilePage({ filter, sorting, reveal }: Request & { reveal: string | undefined }) {
  const [today] = useState(startOfToday);
  const [paging, setPaging] = useState({ filter, sorting, limit: pageSize });
  const limit = isSameQuery(paging) ? paging.limit : pageSize;
  const [result, setResult] = useState<Request & { limit: number; page: FilePage }>();
  const isCurrent = result !== undefined && isSameQuery(result) && result.limit === limit;
  const [failure, setFailure] = useState<StoreFailure>();

  const query = { filter, sorting, today };

  function isSameQuery(other: Request) {
    return other.filter === filter && other.sorting === sorting;
  }

  useEffect(
    () =>
      watchBackend(
        (backend) =>
          backend.WatchFilePage({
            query: { filter, sorting, today },
            limit,
            reveal: reveal ?? null,
          }),
        (page) => setResult({ filter, sorting, limit, page }),
        () => setFailure(new StoreFailure(() => setFailure(undefined))),
      ),
    [filter, sorting, today, limit, reveal],
  );

  if (failure) throw failure;

  function loadMore() {
    if (!isCurrent || result.page.files.length >= result.page.total) return;
    setPaging({ filter, sorting, limit: result.page.files.length + pageSize });
  }

  return { page: result?.page, query, loadMore };
}
