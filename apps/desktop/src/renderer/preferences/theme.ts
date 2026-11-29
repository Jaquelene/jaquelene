import { Schema } from "effect";
import { useLayoutEffect } from "react";
import { ThemeSetting } from "#bridge/theme.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

export const themePreference = createPreference<ThemeSetting>(
  "appearance.theme",
  "system",
  Schema.is(ThemeSetting),
);

export function useApplyTheme() {
  const [theme] = usePreference(themePreference);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    void callBackend((backend) => backend.SetTheme({ theme }));
  }, [theme]);
}
