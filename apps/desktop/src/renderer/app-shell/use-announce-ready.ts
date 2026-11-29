import { useEffect } from "react";
import { readyChannel } from "#bridge/channel.ts";
import { chats } from "#renderer/chats/chats.ts";
import { useStore } from "#renderer/store.ts";

function waitForPaint() {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

async function announceReady() {
  await document.fonts.ready;
  await waitForPaint();
  window.postMessage(readyChannel, "*");
}

export function useAnnounceReady() {
  const areChatsLoaded = useStore(chats) !== undefined;

  useEffect(() => {
    if (areChatsLoaded) void announceReady();
  }, [areChatsLoaded]);
}
