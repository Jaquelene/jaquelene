import { defineSetting } from "@jaquelene/settings";
import { Schema, Struct } from "effect";

interface ThemeDefinition {
  name: string;
  scheme: "light" | "dark";
  background: string;
}

export const themes = {
  "jaquelene-daylight": {
    name: "Jaquelene Daylight",
    scheme: "light",
    background: "#f7f1e9",
  },
  "jaquelene-midnight": {
    name: "Jaquelene Midnight",
    scheme: "dark",
    background: "#0f0e17",
  },
} satisfies Record<string, ThemeDefinition>;

export const systemThemes = {
  light: "jaquelene-daylight",
  dark: "jaquelene-midnight",
} satisfies Record<ThemeDefinition["scheme"], keyof typeof themes>;

export const ThemeSetting = Schema.Literals(["system", ...Struct.keys(themes)]);
export type ThemeSetting = typeof ThemeSetting.Type;

export const appTheme = defineSetting({
  key: "appearance.theme",
  schema: ThemeSetting,
  default: "system",
});
