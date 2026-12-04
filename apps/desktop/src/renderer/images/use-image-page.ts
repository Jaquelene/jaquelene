import { useEffect, useState } from "react";
import type { Filter, ImagePage, Sorting } from "#bridge/image-query.ts";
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
  search: string;
}

export function useImagePage({
  filter,
  sorting,
  search,
  reveal,
}: Request & { reveal: string | undefined }) {
  const [today] = useState(startOfToday);
  const [paging, setPaging] = useState({ filter, sorting, search, limit: pageSize });
  const limit = isSameQuery(paging) ? paging.limit : pageSize;
  const [result, setResult] = useState<Request & { limit: number; page: ImagePage }>();
  const isCurrent = result !== undefined && isSameQuery(result) && result.limit === limit;
  const [failure, setFailure] = useState<StoreFailure>();

  const query = { filter, sorting, search, today };

  function isSameQuery(other: Request) {
    return other.filter === filter && other.sorting === sorting && other.search === search;
  }

  useEffect(
    () =>
      watchBackend(
        (backend) =>
          backend.WatchImagePage({
            query: { filter, sorting, search, today },
            limit,
            reveal: reveal ?? null,
          }),
        (page) => setResult({ filter, sorting, search, limit, page }),
        () => setFailure(new StoreFailure(() => setFailure(undefined))),
      ),
    [filter, sorting, search, today, limit, reveal],
  );

  if (failure) throw failure;

  function loadMore() {
    if (!isCurrent || result.page.images.length >= result.page.total) return;
    setPaging({ filter, sorting, search, limit: result.page.images.length + pageSize });
  }

  return { page: result?.page, query, loadMore };
}
