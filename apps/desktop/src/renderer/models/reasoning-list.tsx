import type { ModelChoice } from "#bridge/providers.ts";
import { effortLabels } from "#renderer/models/format-model.ts";
import type { ModelOption } from "#renderer/models/model-choice.ts";
import { PickerRow } from "#renderer/models/picker-row.tsx";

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
      <div className="min-h-0 overflow-y-auto p-1.5">
        {[null, ...model.efforts].map((effort) => (
          <PickerRow
            key={effort}
            isSelected={choice.effort === effort}
            onSelect={() => onChoose({ ...choice, effort })}
          >
            {effort ? effortLabels[effort] : "Default"}
          </PickerRow>
        ))}
      </div>
    </section>
  );
}
