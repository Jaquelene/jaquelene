import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Popover } from "@jaquelene/ui/popover";
import { type RefObject, useRef } from "react";
import type { ModelChoice, ModelsState, Provider } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { effortLabels } from "#renderer/models/format-model.ts";
import { ModelBrowser } from "#renderer/models/model-browser.tsx";
import type { ModelOption } from "#renderer/models/model-choice.ts";
import { ReasoningList } from "#renderer/models/reasoning-list.tsx";

interface Props {
  providers: readonly Provider[];
  selected: ModelOption | undefined;
  onChoose: (choice: ModelChoice) => void;
  finalFocus: RefObject<HTMLElement | null>;
}

export function ModelPicker({ providers, selected, onChoose, finalFocus }: Props) {
  const search = useRef<HTMLInputElement>(null);

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={selected ? `Model: ${selected.model.name}` : "Choose a model"}
        className="interactive-quiet flex h-7 min-w-0 items-center gap-1.5 rounded-lg px-2.5 text-xs"
      >
        {selected ? <SelectedModel option={selected} /> : <NoModel providers={providers} />}
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0" />
      </Popover.Trigger>
      <Popover.Content
        side="top"
        align="end"
        aria-label="Models"
        initialFocus={search}
        finalFocus={finalFocus}
        className="flex h-96 max-h-(--available-height) w-152 max-w-(--available-width) gap-0 overflow-hidden p-0"
      >
        <ModelBrowser
          providers={providers}
          selected={selected}
          onChoose={onChoose}
          searchRef={search}
        />
        {selected && <ReasoningList selected={selected} onChoose={onChoose} />}
      </Popover.Content>
    </Popover.Root>
  );
}

function SelectedModel({ option: { model, choice } }: { option: ModelOption }) {
  return (
    <>
      <BrandLogo brand={model.maker} />
      <span className="truncate">{model.name}</span>
      {choice.effort && <span className="shrink-0 opacity-70">{effortLabels[choice.effort]}</span>}
    </>
  );
}

function NoModel({ providers }: { providers: readonly Provider[] }) {
  const hasStatus = (status: ModelsState["_tag"]) =>
    providers.some(({ models }) => models._tag === status);

  if (hasStatus("Ready")) return "Choose a model";
  if (providers.length === 0 || hasStatus("Loading")) {
    return <span className="shimmer-text">Loading models…</span>;
  }
  return hasStatus("Failed") ? "Couldn’t load models" : "Connect a provider";
}
