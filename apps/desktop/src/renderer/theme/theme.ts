import { useLayoutEffect } from "react";
import { ThemeSetting } from "#bridge/theme.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { useStore } from "#renderer/store.ts";

export const themePreference = createPreference("appearance.theme", ThemeSetting, "system");

export function useApplyTheme() {
  const theme = useStore(themePreference);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    void callBackend((backend) => backend.SetTheme({ theme }));
  }, [theme]);
}
