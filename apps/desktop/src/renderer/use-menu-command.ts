import { useEffect, useEffectEvent } from "react";
import type { MenuChannel } from "#bridge/channel.ts";

export function useMenuCommand(channel: MenuChannel, onCommand: (payload: unknown) => void) {
  const handleCommand = useEffectEvent(onCommand);

  useEffect(() => {
    function listener({ source, data }: MessageEvent) {
      if (source === window && data?.type === channel) handleCommand(data.payload);
    }

    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, [channel]);
}
