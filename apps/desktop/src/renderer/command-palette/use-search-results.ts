import { useEffect, useState } from "react";
import type { SearchResult } from "#bridge/search-index.ts";
import { callBackend } from "#renderer/backend/client.ts";

const noResults: readonly SearchResult[] = [];

export function useSearchResults(query: string) {
  const [found, setFound] = useState(noResults);

  useEffect(() => {
    if (!query) return;
    const request = new AbortController();
    callBackend((backend) => backend.Search({ query }), request.signal).then(
      setFound,
      () => undefined,
    );
    return () => request.abort();
  }, [query]);

  return query ? found : noResults;
}
