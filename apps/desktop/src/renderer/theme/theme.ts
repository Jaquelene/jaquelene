import { Schema } from "effect";
import { appTheme, ThemeSetting } from "#bridge/theme.ts";
import { settingStore } from "#renderer/settings/setting-store.ts";
import { createStore, type Store } from "#renderer/store.ts";

const { dataset } = document.documentElement;
const store = createStore(Schema.decodeUnknownSync(ThemeSetting)(dataset.theme));
const saved = settingStore(appTheme);

export const themePreference: Store<ThemeSetting> = {
  ...store,
  set(setting) {
    dataset.theme = setting;
    store.set(setting);
    saved.set(setting);
  },
};
