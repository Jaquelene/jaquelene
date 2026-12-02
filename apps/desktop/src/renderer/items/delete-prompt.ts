import { Dialog } from "@jaquelene/ui/dialog";
import type { FinalFocus } from "#renderer/final-focus.ts";
import type { ListItem } from "#renderer/items/list-item.ts";

export interface DeleteRequest {
  items: readonly ListItem[];
  finalFocus: FinalFocus;
}

export function createDeletePrompt(noun: string, pluralNoun = `${noun}s`) {
  const handle = Dialog.createAlertHandle<DeleteRequest>();

  return {
    handle,
    getNoun: (count: number) => (count === 1 ? noun : pluralNoun),
    open: (items: readonly ListItem[], finalFocus: FinalFocus = () => true) =>
      handle.openWithPayload({ items, finalFocus }),
  };
}

export type DeletePrompt = ReturnType<typeof createDeletePrompt>;
