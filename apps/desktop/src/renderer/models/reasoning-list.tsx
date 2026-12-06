import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type KeyboardEvent, useId } from "react";
import type { Effort, ModelChoice } from "#bridge/providers.ts";
import { effortLabels } from "#renderer/models/format-model.ts";
import type { ModelOption } from "#renderer/models/model-choice.ts";
import { SelectionTick } from "#renderer/models/selection-tick.tsx";

const defaultKey = "default";
const steps: Partial<Record<string, 1 | -1>> = { ArrowDown: 1, ArrowUp: -1 };

interface Props {
  selected: ModelOption;
  onChoose: (choice: ModelChoice) => void;
}

export function ReasoningList({ selected: { model, choice }, onChoose }: Props) {
  const headingId = useId();
  const efforts: readonly (Effort | null)[] = [null, ...model.efforts];

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const index = efforts.indexOf(choice.effort);
    const effort = efforts[(index + step + efforts.length) % efforts.length] ?? null;
    onChoose({ ...choice, effort });
    event.currentTarget
      .querySelector<HTMLElement>(`[data-effort="${effort ?? defaultKey}"]`)
      ?.focus();
  }

  return (
    <section className="flex w-36 shrink-0 flex-col pt-1.5">
      <h3
        id={headingId}
        className="flex h-8 shrink-0 items-center px-2 text-xs font-medium text-muted"
      >
        Reasoning
      </h3>
      <ScrollArea
        role="radiogroup"
        aria-labelledby={headingId}
        contentClassName="grid gap-0.5"
        onKeyDown={handleKeyDown}
      >
        {efforts.map((effort) => (
          <button
            key={effort}
            type="button"
            role="radio"
            data-effort={effort ?? defaultKey}
            aria-checked={choice.effort === effort}
            tabIndex={choice.effort === effort ? 0 : -1}
            className="interactive-quiet inner-rounded-1.5 flex h-8 w-full items-center gap-2 px-2 text-left -outline-offset-2 aria-checked:text-foreground"
            onClick={() => onChoose({ ...choice, effort })}
          >
            <SelectionTick isSelected={choice.effort === effort} />
            {effort ? effortLabels[effort] : "Default"}
          </button>
        ))}
      </ScrollArea>
    </section>
  );
}
