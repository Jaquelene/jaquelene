import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Combobox } from "@jaquelene/ui/combobox";
import { Link } from "@tanstack/react-router";
import type { Model, ModelsState } from "#bridge/models.ts";

const shownModels = 100;

const contextFormat = new Intl.NumberFormat("en", { notation: "compact" });
const priceFormat = new Intl.NumberFormat("en", {
  style: "currency",
  currency: "USD",
  maximumSignificantDigits: 3,
});

function formatPrices({ promptPrice, completionPrice }: Model) {
  return promptPrice === 0 && completionPrice === 0
    ? "Free"
    : `${priceFormat.format(promptPrice)} / ${priceFormat.format(completionPrice)}`;
}

function matches({ name, id }: Model, query: string) {
  const text = `${name} ${id}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
}

interface ChoiceProps {
  model: Model | undefined;
  onChoose: (model: Model) => void;
}

export function ModelPicker({
  state,
  ...choice
}: ChoiceProps & { state: ModelsState | undefined }) {
  switch (state?._tag) {
    case "Ready":
      return <ModelCombobox models={state.models} {...choice} />;
    case "Disconnected":
      return <ProvidersLink>Connect OpenRouter to chat</ProvidersLink>;
    case "Failed":
      return <ProvidersLink>Couldn’t load models</ProvidersLink>;
    default:
      return <span className="px-2.5 text-xs text-muted">Loading models…</span>;
  }
}

function ProvidersLink({ children }: { children: string }) {
  return (
    <Link className="px-2.5 text-xs text-muted underline" to="/settings/providers">
      {children}
    </Link>
  );
}

function ModelCombobox({ models, model, onChoose }: ChoiceProps & { models: readonly Model[] }) {
  return (
    <Combobox.Root
      items={models}
      value={model ?? null}
      onValueChange={(next) => {
        if (next) onChoose(next);
      }}
      itemToStringLabel={({ name }) => name}
      isItemEqualToValue={(item, value) => item.id === value.id}
      filter={matches}
      limit={shownModels}
      autoHighlight
    >
      <Combobox.Trigger aria-label="Model">
        <span className="truncate">{model?.name ?? "Choose a model"}</span>
        <HugeiconsIcon icon={ArrowDown01Icon} />
      </Combobox.Trigger>
      <Combobox.Content aria-label="Models">
        <Combobox.Input aria-label="Search models" placeholder="Search models…" />
        <Combobox.Empty>No models found</Combobox.Empty>
        <Combobox.List>
          {(item: Model) => (
            <Combobox.Item key={item.id} value={item}>
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <span className="shrink-0 text-xs text-muted tabular-nums">
                {contextFormat.format(item.contextLength)} · {formatPrices(item)}
              </span>
              <span className="w-3.5 shrink-0">
                <Combobox.ItemIndicator>
                  <HugeiconsIcon icon={Tick02Icon} />
                </Combobox.ItemIndicator>
              </span>
            </Combobox.Item>
          )}
        </Combobox.List>
      </Combobox.Content>
    </Combobox.Root>
  );
}
