import { callBackend } from "#renderer/backend/client.ts";
import { quoteNames } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

function describeLinks(count: number, target: string) {
  if (count === 0) return "";
  return count === 1
    ? ` 1 other document links to ${target}.`
    : ` ${count} other documents link to ${target}.`;
}

export async function describeDocumentUses(items: readonly ListItem[]) {
  const documentIds = items.map(({ id }) => id);
  const { linkingDocumentCount, narratedCampaignTitles, scenarioTitles } = await callBackend(
    (backend) => backend.GetDocumentUses({ documentIds }),
  );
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
