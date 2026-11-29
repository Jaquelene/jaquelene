import { Schema } from "effect";
import { createPreference } from "#renderer/preferences/preference.ts";

export const showThinking = createPreference("chat.showThinking", Schema.Boolean, true);
