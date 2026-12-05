import type { Setting } from "@jaquelene/settings";
import { SettingSwitch } from "#renderer/settings/setting-item.tsx";

export function ShowThinkingItem({ setting }: { setting: Setting<boolean> }) {
  return (
    <SettingSwitch
      setting={setting}
      label="Show thinking"
      description="See how the model worked out its reply"
    />
  );
}
