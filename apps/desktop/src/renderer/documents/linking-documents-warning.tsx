import { useEffect, useState } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

export function LinkingDocumentsWarning({ items }: { items: readonly ListItem[] }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const documentIds = items.map(({ id }) => id);
    callBackend(
      (backend) => backend.CountLinkingDocuments({ documentIds }),
      controller.signal,
    ).then(setCount, () => undefined);
    return () => controller.abort();
  }, [items]);

  if (count === 0) return null;
  const target = items.length === 1 ? "it" : "them";
  return count === 1
    ? ` 1 other document links to ${target}.`
    : ` ${count} other documents link to ${target}.`;
}
