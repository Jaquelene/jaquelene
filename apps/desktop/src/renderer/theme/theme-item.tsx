import { themes, ThemeSetting } from "#bridge/theme.ts";
import { PreferenceSelectItem } from "#renderer/preferences/preference-select-item.tsx";
import { ThemePreview } from "#renderer/theme/theme-preview.tsx";
import { themePreference } from "#renderer/theme/theme.ts";

export function ThemeItem() {
  return (
    <PreferenceSelectItem
      preference={themePreference}
      label="Theme"
      description="Choose how the app looks"
      options={ThemeSetting.literals}
      getLabel={(theme) => (theme === "system" ? "System" : themes[theme].name)}
      renderPreview={(theme) => <ThemePreview theme={theme} />}
    />
  );
}
