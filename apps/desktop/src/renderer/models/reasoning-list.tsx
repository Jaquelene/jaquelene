import { ScrollArea } from "@jaquelene/ui/scroll-area";
import type { ModelChoice } from "#bridge/providers.ts";
import { effortLabels } from "#renderer/models/format-model.ts";
import type { ModelOption } from "#renderer/models/model-choice.ts";
import { SelectionTick } from "#renderer/models/selection-tick.tsx";

interface Props {
  selected: ModelOption;
  onChoose: (choice: ModelChoice) => void;
}

export function ReasoningList({ selected: { model, choice }, onChoose }: Props) {
  return (
    <section aria-label="Reasoning" className="flex w-36 shrink-0 flex-col pt-1.5">
      <h3 className="flex h-8 shrink-0 items-center px-2 text-xs font-medium text-muted">
        Reasoning
      </h3>
      <ScrollArea contentClassName="grid gap-0.5">
        {[null, ...model.efforts].map((effort) => (
          <button
            key={effort}
            type="button"
            aria-pressed={choice.effort === effort}
            className="interactive-quiet inner-rounded-1.5 flex h-8 w-full items-center gap-2 px-2 text-left -outline-offset-2 aria-pressed:text-foreground"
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
