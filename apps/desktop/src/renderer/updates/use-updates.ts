import { useSyncExternalStore } from "react";
import { watchBackend } from "#renderer/backend/client.ts";

const updates = watchBackend((backend) => backend.WatchUpdates());

export function useUpdates() {
  return useSyncExternalStore(updates.subscribe, updates.get);
}
