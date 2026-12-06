import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type KeyboardEvent, useId } from "react";
import type { Effort, ModelChoice } from "#bridge/providers.ts";
import { arrowStep, wrapIndex } from "#renderer/list-step.ts";
import { effortLabels } from "#renderer/models/format-model.ts";
import type { ModelOption } from "#renderer/models/model-choice.ts";
import { SelectionTick } from "#renderer/models/selection-tick.tsx";

interface Props {
  selected: ModelOption;
  onChoose: (choice: ModelChoice) => void;
}

export function ReasoningList({ selected: { model, choice }, onChoose }: Props) {
  const headingId = useId();
  const efforts: readonly (Effort | null)[] = [null, ...model.efforts];

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    const step = arrowStep(event.key);
    if (step === undefined) return;
    event.preventDefault();
    const next = wrapIndex(efforts.indexOf(choice.effort) + step, efforts.length);
    onChoose({ ...choice, effort: efforts[next] ?? null });
    event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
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
