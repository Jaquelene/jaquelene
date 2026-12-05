import { useLayoutEffect } from "react";
import { appTheme } from "#bridge/theme.ts";
import { useSetting } from "#renderer/settings/settings-scope.tsx";

export function useApplyTheme() {
  const theme = useSetting(appTheme).value;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
}
