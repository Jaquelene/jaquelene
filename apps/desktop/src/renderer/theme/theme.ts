import { appTheme, type ThemeSetting } from "#bridge/theme.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";
import type { Store } from "#renderer/store.ts";

const saved = settingStore(appTheme);

export const themePreference: Store<ThemeSetting> = {
  ...saved,
  set(setting) {
    document.documentElement.dataset.theme = setting;
    saved.set(setting);
  },
};
