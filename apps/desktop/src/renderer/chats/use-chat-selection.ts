import { useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useState } from "react";
import type { Chat } from "#bridge/chats.ts";
import { createSelection } from "#renderer/selection.ts";

export function useChatSelection(chats: readonly Chat[]) {
  const router = useRouter();
  const [selection] = useState(createSelection);

  useLayoutEffect(() => selection.setOrder(chats.map(({ id }) => id)), [selection, chats]);

  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ hrefChanged }) => {
        if (hrefChanged) selection.clear();
      }),
    [router, selection],
  );

  return selection;
}
