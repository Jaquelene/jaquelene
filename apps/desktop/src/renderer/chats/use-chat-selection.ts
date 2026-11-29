import { useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useState } from "react";
import type { Chat } from "#bridge/chats.ts";
import { createSelection } from "#renderer/selection.ts";

export function useChatSelection(chats: readonly Chat[], openChatId: string | undefined) {
  const router = useRouter();
  const [selection] = useState(createSelection);

  useLayoutEffect(() => {
    selection.setItems(
      chats.map(({ id }) => id),
      openChatId,
    );
  }, [selection, chats, openChatId]);

  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ hrefChanged }) => {
        if (hrefChanged) selection.clear();
      }),
    [router, selection],
  );

  return selection;
}
