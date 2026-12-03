import { useState } from "react";

export type StopStatus = "idle" | "stopping" | "failed";

export function useStop(onStop: (() => Promise<unknown>) | undefined) {
  const [status, setStatus] = useState<StopStatus>("idle");
  if (!onStop && status !== "idle") setStatus("idle");

  async function stop() {
    if (!onStop || status === "stopping") return;
    setStatus("stopping");
    try {
      await onStop();
    } catch {
      setStatus("failed");
    }
  }

  return { status, stop };
}
