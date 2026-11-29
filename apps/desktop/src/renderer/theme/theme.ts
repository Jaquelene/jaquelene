import { Schema } from "effect";
import { ThemeSetting } from "#bridge/theme.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createStore, type Store } from "#renderer/store.ts";

const { dataset } = document.documentElement;
const store = createStore(Schema.decodeUnknownSync(ThemeSetting)(dataset.theme));

export const themePreference: Store<ThemeSetting> = {
  ...store,
  set(setting) {
    dataset.theme = setting;
    store.set(setting);
    void callBackend((backend) => backend.SetTheme({ setting }));
  },
};
