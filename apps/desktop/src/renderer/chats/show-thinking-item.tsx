import type { ReactNode } from "react";
import { PreferenceSwitchItem } from "#renderer/preferences/preference-switch-item.tsx";
import type { Store } from "#renderer/store.ts";

interface Props {
  preference: Store<boolean>;
  note?: ReactNode;
}

export function ShowThinkingItem({ preference, note }: Props) {
  return (
    <PreferenceSwitchItem
      preference={preference}
      label="Show thinking"
      description="See how the model worked out its reply"
      note={note}
    />
  );
}
