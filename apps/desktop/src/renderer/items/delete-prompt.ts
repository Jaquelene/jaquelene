import { Dialog } from "@jaquelene/ui/dialog";
import type { ListItem } from "#renderer/items/list-item.ts";

export type FinalFocus = () => HTMLElement | boolean | null;

export interface DeleteRequest {
  items: readonly ListItem[];
  finalFocus: FinalFocus;
}

export function createDeletePrompt(noun: string) {
  const handle = Dialog.createAlertHandle<DeleteRequest>();

  return {
    handle,
    getNoun: (count: number) => (count === 1 ? noun : `${noun}s`),
    open: (items: readonly ListItem[], finalFocus: FinalFocus = () => true) =>
      handle.openWithPayload({ items, finalFocus }),
  };
}

export type DeletePrompt = ReturnType<typeof createDeletePrompt>;
