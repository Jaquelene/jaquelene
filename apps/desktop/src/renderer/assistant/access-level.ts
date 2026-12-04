import { toasts } from "@jaquelene/ui/toast";
import { type AccessLevel, defaultAccessLevel } from "#bridge/approvals.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createLiveValue } from "#renderer/backend/live-value.ts";
import type { Store } from "#renderer/store.ts";

const savedLevel = createLiveValue((backend) => backend.WatchAccessLevel());

export const accessLevelLabels: Record<AccessLevel, string> = {
  read: "Read only",
  ask: "Ask first",
  edit: "Edit automatically",
};

export const accessLevelDescriptions: Record<AccessLevel, string> = {
  read: "The assistant reads your documents and campaigns but can’t change them",
  ask: "The assistant asks before it edits or creates a document",
  edit: "The assistant edits and creates documents without asking",
};

export const loadAccessLevel = savedLevel.load;

export const accessLevel: Store<AccessLevel> = {
  get: () => savedLevel.get() ?? defaultAccessLevel,
  subscribe: savedLevel.subscribe,
  failure: savedLevel.failure,
  set: (level) =>
    void callBackend((backend) => backend.SetAccessLevel({ level })).catch(() =>
      toasts.add({ title: "Couldn’t change the assistant’s access" }),
    ),
};
