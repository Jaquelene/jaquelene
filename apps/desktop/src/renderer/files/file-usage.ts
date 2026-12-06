import { type FilePlace, type FileUsage, usageOf } from "#bridge/files.ts";
import { fileUsage } from "#renderer/files/files.ts";
import { quoteNames } from "#renderer/items/delete-prompt.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

export const placePhrases: readonly [FilePlace, string][] = [
  ["scenarios", "Part of"],
  ["campaigns", "Narrator of"],
  ["documents", "Linked from"],
  ["chats", "Sent in"],
];

function describePlaces(usages: readonly FileUsage[], except: ReadonlySet<string> = new Set()) {
  return placePhrases.flatMap(([place, phrase]) => {
    const names = new Set(
      usages.flatMap((usage) =>
        usage[place].flatMap(({ id, name }) => (except.has(id) ? [] : [name])),
      ),
    );
    return names.size === 0 ? [] : [{ phrase, names: [...names] }];
  });
}

export async function describeFileUsage(items: readonly ListItem[]) {
  const usage = await fileUsage.load();
  const ids = new Set(items.map(({ id }) => id));
  return describePlaces(
    items.map(({ id }) => usageOf(usage, id)),
    ids,
  )
    .map(({ phrase, names }) => ` ${phrase} ${quoteNames(names)}.`)
    .join("");
}
