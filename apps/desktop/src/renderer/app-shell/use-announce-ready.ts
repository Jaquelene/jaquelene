import { useEffect } from "react";
import { readyChannel } from "#bridge/channel.ts";
import { chats } from "#renderer/chats/chats.ts";
import { useStore } from "#renderer/store.ts";

function waitForFrame() {
  return new Promise(requestAnimationFrame);
}

async function announceReady() {
  await document.fonts.ready;
  await waitForFrame();
  await waitForFrame();
  window.postMessage(readyChannel, "*");
}

export function useAnnounceReady() {
  const isLoaded = useStore(chats) !== undefined;

  useEffect(() => {
    if (isLoaded) void announceReady();
  }, [isLoaded]);
}
