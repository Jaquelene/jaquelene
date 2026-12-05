import { type AccessLevel, assistantAccess } from "#bridge/approvals.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";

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

export const accessLevel = settingStore(assistantAccess);
