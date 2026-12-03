import { Schema } from "effect";
import { createPreference } from "#renderer/preferences/preference.ts";

export const returnPage = createPreference("app.returnPage", Schema.String, "/");
