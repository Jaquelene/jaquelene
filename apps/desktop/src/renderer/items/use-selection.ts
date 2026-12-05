import { useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useState } from "react";
import { useEscape } from "#renderer/escape.ts";
import type { ListItem } from "#renderer/items/list-item.ts";
import { createSelection } from "#renderer/items/selection.ts";
import { useStoreSelection } from "#renderer/store.ts";

export function useSelection(items: readonly ListItem[], openId: string | undefined) {
  const router = useRouter();
  const [selection] = useState(createSelection);
  const hasSelection = useStoreSelection(selection, ({ ids }) => ids.size > 0);
  useEscape(hasSelection, () => selection.clear());

  useLayoutEffect(() => {
    selection.setItems(
      items.map(({ id }) => id),
      openId,
    );
  }, [selection, items, openId]);

  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ hrefChanged }) => {
        if (hrefChanged) selection.clear();
      }),
    [router, selection],
  );

  return { selection, hasSelection };
}
