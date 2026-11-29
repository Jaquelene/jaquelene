import { BrowserWindow, nativeTheme } from "electron";
import { systemThemes, themes, type ThemeSetting } from "#bridge/theme.ts";

let setting: ThemeSetting = "system";

export function getBackgroundColor() {
  const theme =
    setting === "system"
      ? systemThemes[nativeTheme.shouldUseDarkColors ? "dark" : "light"]
      : setting;
  return themes[theme].background;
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
