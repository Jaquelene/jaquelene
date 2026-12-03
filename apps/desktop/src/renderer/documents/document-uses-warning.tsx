import { useEffect, useState } from "react";
import type { DocumentUses } from "#bridge/documents.ts";
import { callBackend } from "#renderer/backend/client.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

export function DocumentUsesWarning({ items }: { items: readonly ListItem[] }) {
  const [uses, setUses] = useState<DocumentUses>();

  useEffect(() => {
    const controller = new AbortController();
    const documentIds = items.map(({ id }) => id);
    callBackend((backend) => backend.GetDocumentUses({ documentIds }), controller.signal).then(
      setUses,
      () => undefined,
    );
    return () => controller.abort();
  }, [items]);

  if (!uses) return null;
  const { linkingDocumentCount: count, narratedCampaignTitles: titles } = uses;
  const target = items.length === 1 ? "it" : "them";
  const linking =
    count === 0
      ? ""
      : count === 1
        ? ` 1 other document links to ${target}.`
        : ` ${count} other documents link to ${target}.`;
  const narrating =
    titles.length === 0 ? "" : ` Narrator of ${titles.map((title) => `“${title}”`).join(", ")}.`;
  return linking + narrating;
}
