import { Schema } from "effect";
import { createPreference } from "#renderer/preferences/preference.ts";

export const panelPreference = createPreference("chat.panel", Schema.Boolean, false);
