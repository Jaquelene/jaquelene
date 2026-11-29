import { BrowserWindow, nativeTheme } from "electron";
import { systemThemes, themes, type ThemeSetting } from "#bridge/theme.ts";

let setting: ThemeSetting = "system";

export function backgroundColor() {
  const systemTheme = systemThemes[nativeTheme.shouldUseDarkColors ? "dark" : "light"];
  return themes[setting === "system" ? systemTheme : setting].background;
}

export function setTheme(theme: ThemeSetting) {
  setting = theme;
  nativeTheme.themeSource = theme === "system" ? "system" : themes[theme].scheme;
  for (const window of BrowserWindow.getAllWindows()) {
    window.setBackgroundColor(backgroundColor());
  }
}
