import { useEffect, useState } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

export function LinkingNotesWarning({ items }: { items: readonly ListItem[] }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const noteIds = items.map(({ id }) => id);
    callBackend((backend) => backend.CountLinkingNotes({ noteIds }), controller.signal).then(
      setCount,
      () => undefined,
    );
    return () => controller.abort();
  }, [items]);

  if (count === 0) return null;
  const target = items.length === 1 ? "it" : "them";
  return count === 1
    ? ` 1 other note links to ${target}.`
    : ` ${count} other notes link to ${target}.`;
}
