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
    background: "#0f0e17",
  },
} satisfies Record<string, ThemeDefinition>;

export const systemThemes = {
  light: "jaquelene-daylight",
  dark: "jaquelene-midnight",
} satisfies Record<ThemeDefinition["scheme"], keyof typeof themes>;

export const ThemeSetting = Schema.Literals(["system", ...Struct.keys(themes)]);
export type ThemeSetting = typeof ThemeSetting.Type;

export class ThemeRpcs extends RpcGroup.make(
  Rpc.make("SetTheme", { payload: { setting: ThemeSetting } }),
) {}
