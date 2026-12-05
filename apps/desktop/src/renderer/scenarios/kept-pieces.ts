import { callBackend } from "#renderer/backend/client.ts";
import { quoteNames } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

export async function describeKeptPieces(items: readonly ListItem[]) {
  const scenarioIds = items.map(({ id }) => id);
  const names = await callBackend((backend) => backend.GetKeptScenarioPieces({ scenarioIds }));
  return names.length === 0
    ? ""
    : ` Keeps ${quoteNames(names)}, still used by other scenarios or campaigns.`;
}
