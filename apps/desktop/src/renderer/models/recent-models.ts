import { Schema } from "effect";
import { isSameModel, ModelChoice } from "#bridge/providers.ts";
import { createPreference } from "#renderer/preferences/preference.ts";

const recentLimit = 5;

const recentModels = createPreference<readonly ModelChoice[]>(
  "chat.recentModels",
  Schema.Array(ModelChoice),
  [],
);

export const getRecentModels = recentModels.get;

export function rememberModel(choice: ModelChoice) {
  const others = recentModels.get().filter((recent) => !isSameModel(recent, choice));
  recentModels.set([choice, ...others].slice(0, recentLimit));
}
