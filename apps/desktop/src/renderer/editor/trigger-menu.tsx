import type { Trigger, TriggerKey } from "@jaquelene/markdown/editor";
import { OptionMenu } from "@jaquelene/ui/option-menu";
import { type ReactNode, useEffect, useEffectEvent, useState } from "react";

export interface Choice {
  id: string;
  label: string;
  detail?: string;
  icon: ReactNode;
  skipsAutoHighlight?: boolean;
  choose: () => void;
}

export interface ChoiceGroup {
  label: string;
  choices: readonly Choice[];
}

interface Props {
  trigger: Trigger;
  groups: readonly ChoiceGroup[];
}

export function TriggerMenu({ trigger, groups }: Props) {
  const { query, listenForKeys } = trigger;
  const [highlight, setHighlight] = useState<{ query: string; index: number }>();
  const choices = groups.flatMap((group) => group.choices);
  const initialIndex = choices[0]?.skipsAutoHighlight ? -1 : 0;
  const index =
    highlight?.query === query ? Math.min(highlight.index, choices.length - 1) : initialIndex;

  const handleKey = useEffectEvent((key: TriggerKey) => {
    if (choices.length === 0) return false;
    if (key === "Enter" || key === "Tab") {
      const highlighted = choices[index];
      highlighted?.choose();
      return highlighted !== undefined;
    }
    const next = key === "ArrowDown" ? index + 1 : Math.max(index, 0) - 1;
    setHighlight({ query, index: (next + choices.length) % choices.length });
    return true;
  });

  useEffect(() => listenForKeys((key) => handleKey(key)), [listenForKeys]);

  if (choices.length === 0) return null;

  return (
    <OptionMenu.Root aria-label="Suggestions">
      {groups
        .filter((group) => group.choices.length > 0)
        .map((group) => (
          <OptionMenu.Group key={group.label} label={group.label}>
            {group.choices.map((choice) => (
              <OptionMenu.Option
                key={choice.id}
                highlighted={choice === choices[index]}
                onHighlight={() => setHighlight({ query, index: choices.indexOf(choice) })}
                onClick={choice.choose}
              >
                {choice.icon}
                <span className="truncate">{choice.label}</span>
                {choice.detail && <OptionMenu.Detail>{choice.detail}</OptionMenu.Detail>}
              </OptionMenu.Option>
            ))}
          </OptionMenu.Group>
        ))}
    </OptionMenu.Root>
  );
}
