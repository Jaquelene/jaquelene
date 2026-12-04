import type { SelectOptions } from "#renderer/items/selection.ts";
import { createStore } from "#renderer/store.ts";

export interface ImageSelection {
  all: boolean;
  ids: ReadonlySet<string>;
  anchor: string | undefined;
}

const none: ImageSelection = { all: false, ids: new Set(), anchor: undefined };

export function isImageSelected({ all, ids }: ImageSelection, assetId: string) {
  return ids.has(assetId) !== all;
}

export function countSelected({ all, ids }: ImageSelection, total: number) {
  return all ? total - ids.size : ids.size;
}

function flip(ids: ReadonlySet<string>, id: string) {
  const flipped = new Set(ids);
  if (!flipped.delete(id)) flipped.add(id);
  return flipped;
}

export function createImageSelection() {
  const { get, set, subscribe } = createStore(none);
  let order: readonly string[] = [];

  function update(next: ImageSelection) {
    set(!next.all && next.ids.size === 0 ? none : next);
  }

  return {
    get,
    subscribe,
    setLoaded(nextOrder: readonly string[], total: number) {
      order = nextOrder;
      const current = get();
      const kept = order.filter((id) => current.ids.has(id));
      if (current.all && total - kept.length <= 0) set(none);
      else if (kept.length < current.ids.size) update({ ...current, ids: new Set(kept) });
    },
    selectAll() {
      update({ all: true, ids: new Set(), anchor: get().anchor ?? order[0] });
    },
    clear() {
      if (get() !== none) set(none);
    },
    select(id: string, { extend, toggle }: SelectOptions) {
      const { all, ids, anchor } = get();
      if (extend) {
        const from = anchor !== undefined && order.includes(anchor) ? anchor : id;
        const [start, end] = [order.indexOf(from), order.indexOf(id)].sort((a, b) => a - b);
        const range = order.slice(start, end + 1);
        const next = all
          ? new Set([...ids].filter((held) => !range.includes(held)))
          : new Set(toggle ? [...ids, ...range] : range);
        update({ all, ids: next, anchor: from });
      } else if (toggle) {
        update({ all, ids: flip(ids, id), anchor: id });
      } else {
        update({ all: false, ids: new Set([id]), anchor: id });
      }
    },
  };
}

export type ImageSelectionStore = ReturnType<typeof createImageSelection>;
