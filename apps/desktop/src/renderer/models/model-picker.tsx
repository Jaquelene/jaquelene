import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Popover } from "@jaquelene/ui/popover";
import { useRef } from "react";
import type { ModelsState, Provider } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { effortLabels } from "#renderer/models/format-model.ts";
import { ModelBrowser } from "#renderer/models/model-browser.tsx";
import type { ModelOption, ModelSelection } from "#renderer/models/model-choice.ts";
import { ReasoningList } from "#renderer/models/reasoning-list.tsx";
import { SelectionTick } from "#renderer/models/selection-tick.tsx";

const automaticLabel = "Automatic";

interface Automatic {
  description: string;
  choose: () => void;
}

interface Props {
  modelSelection: ModelSelection;
  getFinalFocus?: () => HTMLElement | null;
  automatic?: Automatic;
  choosesEffort?: boolean;
}

export function ModelPicker({
  modelSelection,
  getFinalFocus,
  automatic,
  choosesEffort = true,
}: Props) {
  const { providers, selected, choose } = modelSelection;
  const search = useRef<HTMLInputElement>(null);

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={selected ? `Model: ${selected.model.name}` : "Choose a model"}
        className="interactive-quiet flex h-7 min-w-0 items-center gap-1.5 rounded-lg px-2.5"
      >
        {selected ? (
          <SelectedModel option={selected} showsEffort={choosesEffort} />
        ) : (
          <NoModel
            providers={providers}
            emptyLabel={automatic ? automaticLabel : "Choose a model"}
          />
        )}
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0" />
      </Popover.Trigger>
      <Popover.Content
        side="top"
        align="end"
        aria-label="Models"
        initialFocus={search}
        finalFocus={getFinalFocus}
        className="flex h-96 max-h-(--available-height) w-152 max-w-(--available-width) flex-col gap-0 overflow-hidden p-0"
      >
        {automatic && (
          <button
            type="button"
            aria-pressed={!selected}
            className="interactive-quiet flex h-11 shrink-0 items-center gap-2 border-b border-edge px-3.5 text-left aria-pressed:text-foreground"
            onClick={automatic.choose}
          >
            <SelectionTick isSelected={!selected} />
            <span className="font-medium">{automaticLabel}</span>
            <span className="truncate text-muted">{automatic.description}</span>
          </button>
        )}
        <div className="flex min-h-0 flex-1">
          <ModelBrowser
            providers={providers}
            selected={selected}
            onChoose={choose}
            searchRef={search}
          />
          {selected && choosesEffort && <ReasoningList selected={selected} onChoose={choose} />}
        </div>
      </Popover.Content>
    </Popover.Root>
  );
}

function SelectedModel({
  option: { model, choice },
  showsEffort,
}: {
  option: ModelOption;
  showsEffort: boolean;
}) {
  return (
    <>
      <BrandLogo brand={model.maker} />
      <span className="truncate">{model.name}</span>
      {showsEffort && choice.effort && (
        <span className="shrink-0 opacity-60">{effortLabels[choice.effort]}</span>
      )}
    </>
  );
}

interface NoModelProps {
  providers: readonly Provider[];
  emptyLabel: string;
}

function NoModel({ providers, emptyLabel }: NoModelProps) {
  const hasStatus = (status: ModelsState["_tag"]) =>
    providers.some(({ models }) => models._tag === status);

  if (hasStatus("Ready")) return emptyLabel;
  if (hasStatus("Loading")) return <span className="shimmer-text">Loading models…</span>;
  return hasStatus("Failed") ? "Couldn’t load models" : "Set up a provider";
}
