import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { Popover } from "@jaquelene/ui/popover";
import { useRef } from "react";
import type { Effort, ModelsState, Provider } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { menuTick } from "#renderer/menu-tick.tsx";
import { effortLabels } from "#renderer/models/format-model.ts";
import { hasAnyModels, ModelBrowser, NoModels } from "#renderer/models/model-browser.tsx";
import type { ModelOption, ModelSelection } from "#renderer/models/model-choice.ts";

const defaultEffort = "default";
const triggerStyle = "interactive-quiet flex h-7 min-w-0 items-center gap-1.5 rounded-lg px-2.5";

interface Props {
  modelSelection: ModelSelection;
  getFinalFocus?: () => HTMLElement | null;
  choosesEffort?: boolean;
}

export function ModelPicker({ modelSelection, getFinalFocus, choosesEffort = true }: Props) {
  const { providers, selected, choose } = modelSelection;
  const search = useRef<HTMLInputElement>(null);

  return (
    <div className="flex min-w-0 items-center">
      <Popover.Root>
        <Popover.Trigger
          aria-label={selected ? `Model: ${selected.model.name}` : "Choose a model"}
          className={triggerStyle}
        >
          {selected ? (
            <>
              <BrandLogo brand={selected.model.maker} />
              <span className="truncate">{selected.model.name}</span>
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
            hasAnyModels(providers)
              ? "flex h-112 max-h-(--available-height) w-120 max-w-(--available-width) gap-0 overflow-hidden p-0"
              : "w-80 max-w-(--available-width) p-0"
          }
        >
          {hasAnyModels(providers) ? (
            <ModelBrowser
              providers={providers}
              selected={selected}
              onChoose={choose}
              searchRef={search}
            />
          ) : (
            <NoModels providers={providers} />
          )}
        </Popover.Content>
      </Popover.Root>
      {choosesEffort && selected && selected.model.efforts.length > 0 && (
        <EffortMenu
          option={selected}
          onChoose={(effort) => choose({ ...selected.choice, effort })}
        />
      )}
    </div>
  );
}

function EffortMenu({
  option: { model, choice },
  onChoose,
}: {
  option: ModelOption;
  onChoose: (effort: Effort | null) => void;
}) {
  const label = choice.effort ? effortLabels[choice.effort] : "Default";

  return (
    <Menu.Root>
      <Menu.Trigger aria-label={`Reasoning: ${label}`} className={triggerStyle}>
        {label}
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0" />
      </Menu.Trigger>
      <Menu.Content side="top" align="end">
        <Menu.GroupLabel>Reasoning</Menu.GroupLabel>
        <Menu.RadioGroup
          value={choice.effort ?? defaultEffort}
          onValueChange={(value) =>
            onChoose(model.efforts.find((effort) => effort === value) ?? null)
          }
        >
          <Menu.RadioItem value={defaultEffort} indicator={menuTick} closeOnClick>
            Default
          </Menu.RadioItem>
          {model.efforts.map((effort) => (
            <Menu.RadioItem key={effort} value={effort} indicator={menuTick} closeOnClick>
              {effortLabels[effort]}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Content>
    </Menu.Root>
  );
}

function NoModel({ providers }: { providers: readonly Provider[] }) {
  const hasStatus = (status: ModelsState["_tag"]) =>
    providers.some(({ models }) => models._tag === status);

  if (hasStatus("Ready")) return "Choose a model";
  if (hasStatus("Loading")) return <span className="shimmer-text">Loading models…</span>;
  return hasStatus("Failed") ? "Couldn’t load models" : "Connect a provider";
}
