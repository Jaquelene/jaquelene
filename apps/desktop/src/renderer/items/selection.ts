import { createStore } from "#renderer/store.ts";

interface SelectionState {
  ids: ReadonlySet<string>;
  anchor: string | undefined;
}

export interface SelectOptions {
  extend: boolean;
  toggle: boolean;
}

const empty: SelectionState = { ids: new Set(), anchor: undefined };

function flip(ids: ReadonlySet<string>, id: string) {
  const flipped = new Set(ids);
  if (!flipped.delete(id)) flipped.add(id);
  return flipped;
}

export function createSelection() {
  const { get, set, subscribe } = createStore(empty);
  let order: readonly string[] = [];
  let openId: string | undefined;

  function update(ids: ReadonlySet<string>, anchor: string | undefined) {
    set(ids.size > 0 ? { ids, anchor } : empty);
  }

  function clear() {
    if (get().ids.size > 0) set(empty);
  }

  return {
    get,
    subscribe,
    clear,
    setItems(nextOrder: readonly string[], nextOpenId: string | undefined) {
      order = nextOrder;
      openId = order.find((id) => id === nextOpenId);
      const { ids, anchor } = get();
      const kept = order.filter((id) => ids.has(id));
      if (kept.length < ids.size) update(new Set(kept), anchor);
    },
    selectAll() {
      update(new Set(order), get().anchor ?? order[0]);
    },
    select(id: string, { extend, toggle }: SelectOptions) {
      const joined = openId === id ? undefined : openId;
      const current = get();
      const { ids, anchor } =
        joined !== undefined && current.ids.size === 0
          ? { ids: new Set([joined]), anchor: joined }
          : current;

      if (extend) {
        const from = anchor !== undefined && order.includes(anchor) ? anchor : id;
        const [start, end] = [order.indexOf(from), order.indexOf(id)].sort((a, b) => a - b);
        const range = order.slice(start, end + 1);
        update(new Set(toggle ? [...ids, ...range] : range), from);
        return;
      }

      if (!toggle) {
        update(new Set([id]), id);
        return;
      }

      const flipped = flip(ids, id);
      if (joined !== undefined && flipped.size === 1 && flipped.has(joined)) clear();
      else update(flipped, id);
    },
  };
}

export type Selection = ReturnType<typeof createSelection>;
