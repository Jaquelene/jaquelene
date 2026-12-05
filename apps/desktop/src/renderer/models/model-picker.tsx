import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Popover } from "@jaquelene/ui/popover";
import { useRef } from "react";
import type { ModelsState, Provider } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { effortLabels } from "#renderer/models/format-model.ts";
import { hasAnyModels, ModelBrowser, NoModels } from "#renderer/models/model-browser.tsx";
import type { ModelSelection } from "#renderer/models/model-choice.ts";
import { ReasoningList } from "#renderer/models/reasoning-list.tsx";

interface Props {
  modelSelection: ModelSelection;
  getFinalFocus?: () => HTMLElement | null;
  choosesEffort?: boolean;
}

export function ModelPicker({ modelSelection, getFinalFocus, choosesEffort = true }: Props) {
  const { providers, selected, choose } = modelSelection;
  const search = useRef<HTMLInputElement>(null);

  const isReady = hasAnyModels(providers);
  const showsReasoning = choosesEffort && selected !== undefined;

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={selected ? `Model: ${selected.model.name}` : "Choose a model"}
        className="interactive-quiet flex h-7 min-w-0 items-center gap-1.5 rounded-lg px-2.5"
      >
        {selected ? (
          <>
            <BrandLogo brand={selected.model.maker} />
            <span className="truncate">{selected.model.name}</span>
            {showsReasoning && selected.choice.effort && (
              <span className="shrink-0 opacity-60">{effortLabels[selected.choice.effort]}</span>
            )}
          </>
        ) : (
          <NoModel providers={providers} />
        )}
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0" />
      </Popover.Trigger>
      <Popover.Content
        side="top"
        align="end"
        aria-label="Models"
        initialFocus={search}
        finalFocus={getFinalFocus}
        className={
          isReady
            ? `flex h-112 max-h-(--available-height) max-w-(--available-width) gap-0 overflow-hidden p-0 ${showsReasoning ? "w-156" : "w-120"}`
            : "w-80 max-w-(--available-width) p-0"
        }
      >
        {isReady ? (
          <>
            <ModelBrowser
              providers={providers}
              selected={selected}
              onChoose={choose}
              searchRef={search}
            />
            {showsReasoning && <ReasoningList selected={selected} onChoose={choose} />}
          </>
        ) : (
          <NoModels providers={providers} />
        )}
      </Popover.Content>
    </Popover.Root>
  );
}

function NoModel({ providers }: { providers: readonly Provider[] }) {
  const hasStatus = (status: ModelsState["_tag"]) =>
    providers.some(({ models }) => models._tag === status);

  if (hasStatus("Ready")) return "Choose a model";
  if (hasStatus("Loading")) return <span className="shimmer-text">Loading models…</span>;
  return hasStatus("Failed") ? "Couldn’t load models" : "Connect a provider";
}
