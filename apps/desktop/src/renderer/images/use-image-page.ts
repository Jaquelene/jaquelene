import { useEffect, useState } from "react";
import type { Filter, ImagePage, Sorting } from "#bridge/image-query.ts";
import { watchBackend } from "#renderer/backend/client.ts";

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

export function useImagePage({ filter, sorting, search }: Request) {
  const [today] = useState(startOfToday);
  const [page, setPage] = useState<ImagePage>();
  const [paging, setPaging] = useState({ filter, sorting, search, limit: pageSize });
  const isSameQuery =
    paging.filter === filter && paging.sorting === sorting && paging.search === search;
  const limit = isSameQuery ? paging.limit : pageSize;

  useEffect(
    () =>
      watchBackend(
        (backend) => backend.WatchImagePage({ query: { filter, sorting, search, today }, limit }),
        setPage,
        () => undefined,
      ),
    [filter, sorting, search, today, limit],
  );

  function loadMore() {
    if (!page || page.images.length < limit || page.images.length >= page.total) return;
    setPaging({ filter, sorting, search, limit: limit + pageSize });
  }

  return { page, loadMore };
}
