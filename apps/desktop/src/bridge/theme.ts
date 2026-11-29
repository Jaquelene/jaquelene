import { Schema, Struct } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";

interface ThemeDefinition {
  name: string;
  scheme: "light" | "dark";
  background: string;
}

export const themes = {
  "jaquelene-daylight": {
    name: "Jaquelene Daylight",
    scheme: "light",
    background: "#eff2f9",
  },
  "jaquelene-midnight": {
    name: "Jaquelene Midnight",
    scheme: "dark",
    background: "#0b0f17",
  },
} as const satisfies Record<string, ThemeDefinition>;
export type ThemeId = keyof typeof themes;

export const systemThemes: Record<ThemeDefinition["scheme"], ThemeId> = {
  light: "jaquelene-daylight",
  dark: "jaquelene-midnight",
};

export const ThemeSetting = Schema.Literals(["system", ...Struct.keys(themes)]);
export type ThemeSetting = typeof ThemeSetting.Type;

export class ThemeRpcs extends RpcGroup.make(
  Rpc.make("SetTheme", { payload: { theme: ThemeSetting } }),
) {}
