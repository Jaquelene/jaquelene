import { Dialog } from "@jaquelene/ui/dialog";
import type { ListItem } from "#renderer/selectable-list/list-item.ts";

export function createDeletePrompt(noun: string) {
  const handle = Dialog.createAlertHandle<readonly ListItem[]>();

  return {
    handle,
    getNoun: (count: number) => (count === 1 ? noun : `${noun}s`),
    open: (items: readonly ListItem[]) => handle.openWithPayload(items),
  };
}

export type DeletePrompt = ReturnType<typeof createDeletePrompt>;
