import { toasts } from "@jaquelene/ui/toast";
import type { Narrator } from "#bridge/narrators.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";

export const narrators = createLiveValue((backend) => backend.WatchNarrators());

export function saveNarrator(narrator: Narrator) {
  callBackend((backend) => backend.SaveNarrator(narrator)).catch(() =>
    toasts.add({ title: "Couldn’t save the narrator" }),
  );
}

export function deleteNarrator(id: string) {
  callBackend((backend) => backend.DeleteNarrator({ id })).catch(() =>
    toasts.add({ title: "Couldn’t delete the narrator" }),
  );
}
