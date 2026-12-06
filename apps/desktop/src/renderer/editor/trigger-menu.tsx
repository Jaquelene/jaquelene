import type { Trigger, TriggerKey } from "@jaquelene/markdown/editor";
import { OptionMenu } from "@jaquelene/ui/option-menu";
import { type ReactNode, useEffect, useEffectEvent, useLayoutEffect, useState } from "react";
import { wrapIndex } from "#renderer/list-step.ts";

export interface Choice {
  id: string;
  label: string;
  detail?: string;
  icon: ReactNode;
  isFallback?: boolean;
  choose: () => void;
}

interface ChoiceGroup {
  label: string;
  choices: readonly Choice[];
}

interface Props {
  trigger: Trigger;
  groups: readonly ChoiceGroup[];
}

export function TriggerMenu({ trigger, groups }: Props) {
  const { query, close, listenForKeys } = trigger;
  const [highlight, setHighlight] = useState({ query, index: 0 });
  const choices = groups.flatMap((group) => group.choices);
  const index = highlight.query === query ? Math.min(highlight.index, choices.length - 1) : 0;
  const isUnmatched = /\s/.test(query) && choices.every(({ isFallback }) => isFallback);

  useLayoutEffect(() => {
    if (isUnmatched) close();
  }, [isUnmatched, close]);

  const handleKey = useEffectEvent((key: TriggerKey, isRepeat: boolean) => {
    const highlighted = choices[index];
    if (!highlighted) return false;
    if (key === "Enter" || key === "Tab") {
      if (!isRepeat) highlighted.choose();
    } else {
      const step = key === "ArrowDown" ? 1 : -1;
      setHighlight({ query, index: wrapIndex(index + step, choices.length) });
    }
    return true;
  });

  useEffect(() => listenForKeys((key, isRepeat) => handleKey(key, isRepeat)), [listenForKeys]);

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
