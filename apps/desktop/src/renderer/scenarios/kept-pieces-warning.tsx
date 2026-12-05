import { useEffect, useState } from "react";
import { callBackend } from "#renderer/backend/client.ts";
import { quoteNames } from "#renderer/items/delete-dialog.tsx";
import type { ListItem } from "#renderer/items/list-item.ts";

export function KeptPiecesWarning({ items }: { items: readonly ListItem[] }) {
  const [names, setNames] = useState<readonly string[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const scenarioIds = items.map(({ id }) => id);
    callBackend(
      (backend) => backend.GetKeptScenarioPieces({ scenarioIds }),
      controller.signal,
    ).then(setNames, () => undefined);
    return () => controller.abort();
  }, [items]);

  if (names.length === 0) return null;
  return ` Keeps ${quoteNames(names)}, still used by other scenarios or campaigns.`;
}
