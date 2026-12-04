import { useEffect, useState } from "react";
import type { DocumentUses } from "#bridge/documents.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { quoteNames } from "#renderer/items/delete-dialog.tsx";
import type { ListItem } from "#renderer/items/list-item.ts";

function describeLinks(count: number, target: string) {
  if (count === 0) return "";
  return count === 1
    ? ` 1 other document links to ${target}.`
    : ` ${count} other documents link to ${target}.`;
}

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
  const { linkingDocumentCount, narratedCampaignTitles, scenarioTitles } = uses;
  const narrating =
    narratedCampaignTitles.length === 0
      ? ""
      : ` Narrator of ${quoteNames(narratedCampaignTitles)}.`;
  const inScenarios = scenarioTitles.length === 0 ? "" : ` Part of ${quoteNames(scenarioTitles)}.`;
  return (
    describeLinks(linkingDocumentCount, items.length === 1 ? "it" : "them") +
    narrating +
    inScenarios
  );
}
