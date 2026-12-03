import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import type { Store } from "#renderer/store.ts";

export function ShowThinkingItem({ preference }: { preference: Store<boolean> }) {
  return (
    <PreferenceSwitchItem
      preference={preference}
      label="Show thinking"
      description="See how the model worked out its reply"
    />
  );
}
