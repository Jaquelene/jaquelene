import { Dialog } from "@jaquelene/ui/dialog";
import type { FinalFocus } from "#renderer/final-focus.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

type Describe = (items: readonly ListItem[]) => string | Promise<string>;

export interface DeleteRequest {
  items: readonly ListItem[];
  finalFocus: FinalFocus;
  warning: string;
}

export function quoteNames(names: Iterable<string>) {
  return Array.from(names, (name) => `“${name}”`).join(", ");
}

async function warningFor(items: readonly ListItem[], describe: Describe | undefined) {
  try {
    return (await describe?.(items)) ?? "";
  } catch {
    return "";
  }
}

export function createDeletePrompt(noun: string, describe?: Describe) {
  const handle = Dialog.createAlertHandle<DeleteRequest>();

  return {
    handle,
    getNoun: (count: number) => (count === 1 ? noun : `${noun}s`),
    open: async (items: readonly ListItem[], finalFocus: FinalFocus = () => true) => {
      const warning = await warningFor(items, describe);
      handle.openWithPayload({ items, finalFocus, warning });
    },
  };
}

export type DeletePrompt = ReturnType<typeof createDeletePrompt>;
