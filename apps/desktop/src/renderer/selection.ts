import { createStore } from "#renderer/store.ts";

interface SelectionState {
  ids: ReadonlySet<string>;
  anchor: string | undefined;
}

interface SelectOptions {
  extend: boolean;
  toggle: boolean;
  openId: string | undefined;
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
    setOrder(nextOrder: readonly string[]) {
      order = nextOrder;
      const { ids, anchor } = get();
      const present = new Set(order);
      const kept = [...ids].filter((id) => present.has(id));
      if (kept.length < ids.size) update(new Set(kept), anchor);
    },
    selectAll() {
      update(new Set(order), get().anchor ?? order[0]);
    },
    toggle(id: string) {
      update(flip(get().ids, id), id);
    },
    select(id: string, { extend, toggle, openId }: SelectOptions) {
      const joined =
        openId !== undefined && openId !== id && order.includes(openId) ? openId : undefined;
      const current = get();
      const { ids, anchor } =
        joined !== undefined && current.ids.size === 0
          ? { ids: new Set([joined]), anchor: joined }
          : current;
      const from = anchor === undefined ? -1 : order.indexOf(anchor);
      const to = order.indexOf(id);

      if (extend && from !== -1 && to !== -1) {
        const range = order.slice(Math.min(from, to), Math.max(from, to) + 1);
        update(new Set(toggle ? [...ids, ...range] : range), anchor);
        return;
      }

      const flipped = flip(ids, id);
      if (joined !== undefined && flipped.size === 1 && flipped.has(joined)) clear();
      else update(flipped, id);
    },
  };
}

export type Selection = ReturnType<typeof createSelection>;
