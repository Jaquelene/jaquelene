import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Item } from "@jaquelene/ui/item";
import { Select } from "@jaquelene/ui/select";
import { themes, ThemeSetting } from "#bridge/theme.ts";
import { usePreference } from "#renderer/preferences/preference.ts";
import { themePreference } from "#renderer/preferences/theme.ts";
import { ThemePreview } from "#renderer/settings/theme-preview.tsx";

function getLabel(theme: ThemeSetting) {
  return theme === "system" ? "System" : themes[theme].name;
}

function ThemeOption({ theme }: { theme: ThemeSetting }) {
  return (
    <>
      <ThemePreview theme={theme} />
      {getLabel(theme)}
    </>
  );
}

export function ThemeItem() {
  const [theme, setTheme] = usePreference(themePreference);

  return (
    <Item.Root>
      <Item.Content>
        <Item.Label nativeLabel={false} render={<div />}>
          Theme
        </Item.Label>
        <Item.Description>Choose how the app looks</Item.Description>
      </Item.Content>
      <Item.Control>
        <Select.Root value={theme} onValueChange={(value) => value && setTheme(value)}>
          <Select.Trigger className="pl-1">
            <Select.Value>
              <ThemeOption theme={theme} />
            </Select.Value>
            <Select.Icon>
              <HugeiconsIcon icon={ArrowDown01Icon} />
            </Select.Icon>
          </Select.Trigger>
          <Select.Content>
            {ThemeSetting.literals.map((option) => (
              <Select.Item key={option} value={option} label={getLabel(option)}>
                <Select.ItemText>
                  <ThemeOption theme={option} />
                </Select.ItemText>
                <Select.ItemIndicator>
                  <HugeiconsIcon icon={Tick02Icon} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </Item.Control>
    </Item.Root>
  );
}
