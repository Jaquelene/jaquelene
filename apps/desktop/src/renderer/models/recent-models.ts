import { Schema } from "effect";
import { isSameModel, ModelChoice } from "#bridge/providers.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

const recentLimit = 5;

const recentModels = createPreference<readonly ModelChoice[]>(
  "chat.recentModels",
  Schema.Array(ModelChoice),
  [],
);

export function useRecentModels() {
  return usePreference(recentModels)[0];
}

export function rememberModel(choice: ModelChoice) {
  const others = recentModels.get().filter((recent) => !isSameModel(recent, choice));
  recentModels.set([choice, ...others].slice(0, recentLimit));
}
