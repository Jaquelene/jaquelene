import { appTheme, themes, ThemeSetting } from "#bridge/theme.ts";
import { SettingSelect } from "#renderer/settings/setting-item.tsx";
import { ThemePreview } from "#renderer/theme/theme-preview.tsx";

export function ThemeItem() {
  return (
    <SettingSelect
      setting={appTheme}
      label="Theme"
      description="Choose how the app looks"
      options={ThemeSetting.literals}
      getLabel={(theme) => (theme === "system" ? "System" : themes[theme].name)}
      renderPreview={(theme) => <ThemePreview theme={theme} />}
    />
  );
}
