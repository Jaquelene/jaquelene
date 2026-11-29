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
    <section aria-label="Reasoning" className="flex w-40 shrink-0 flex-col border-l border-edge">
      <h3 className="flex h-10 shrink-0 items-center border-b border-edge px-3.5 text-muted">
        Reasoning
      </h3>
      <ScrollArea contentClassName="p-1.5">
        {[null, ...model.efforts].map((effort) => (
          <button
            key={effort}
            type="button"
            aria-pressed={choice.effort === effort}
            className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-muted -outline-offset-2 hover:bg-hover hover:text-foreground aria-pressed:text-foreground"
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
