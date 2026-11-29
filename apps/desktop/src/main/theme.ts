import { BrowserWindow, nativeTheme } from "electron";
import { systemThemes, themes, type ThemeSetting } from "#bridge/theme.ts";

let setting: ThemeSetting = "system";

export function getBackgroundColor() {
  const scheme = nativeTheme.shouldUseDarkColors ? "dark" : "light";
  return themes[setting === "system" ? systemThemes[scheme] : setting].background;
}

export function updateWindowBackgrounds() {
  for (const window of BrowserWindow.getAllWindows()) {
    window.setBackgroundColor(getBackgroundColor());
  }
}

export function setTheme(newSetting: ThemeSetting) {
  setting = newSetting;
  nativeTheme.themeSource = setting === "system" ? "system" : themes[setting].scheme;
  updateWindowBackgrounds();
}
