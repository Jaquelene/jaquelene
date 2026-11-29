import { useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useState } from "react";
import type { ListItem } from "#renderer/items/list-item.ts";
import { createSelection } from "#renderer/items/selection.ts";

export function useSelection(items: readonly ListItem[], openId: string | undefined) {
  const router = useRouter();
  const [selection] = useState(createSelection);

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

  return selection;
}
