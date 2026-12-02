import { useEffect, useState } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

export function LinkingEntriesWarning({ items }: { items: readonly ListItem[] }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const entryIds = items.map(({ id }) => id);
    callBackend((backend) => backend.CountLinkingEntries({ entryIds }), controller.signal).then(
      setCount,
      () => undefined,
    );
    return () => controller.abort();
  }, [items]);

  if (count === 0) return null;
  const target = items.length === 1 ? "it" : "them";
  return count === 1
    ? ` 1 other entry links to ${target}.`
    : ` ${count} other entries link to ${target}.`;
}
