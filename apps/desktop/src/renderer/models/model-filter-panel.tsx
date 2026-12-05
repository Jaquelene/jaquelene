import AiBrain03Icon from "@hugeicons-pro/core-stroke-rounded/AiBrain03Icon";
import ArrowLeft01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowLeft01Icon";
import Building03Icon from "@hugeicons-pro/core-stroke-rounded/Building03Icon";
import Coins01Icon from "@hugeicons-pro/core-stroke-rounded/Coins01Icon";
import Plug01Icon from "@hugeicons-pro/core-stroke-rounded/Plug01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { IconButton } from "@jaquelene/ui/icon-button";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { type Brand, Capability, type Provider } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { capabilityLabels } from "#renderer/models/format-model.ts";
import {
  costKinds,
  costLabels,
  countFilters,
  type ModelFilters,
  noFilters,
} from "#renderer/models/model-filters.ts";
import { SelectionTick } from "#renderer/models/selection-tick.tsx";
import { toggleValue } from "#renderer/toggle-value.ts";

const summaryLimit = 2;

interface Choice<Value extends string> {
  value: Value;
  label: string;
  brand?: Brand;
}

interface FilterSection {
  label: string;
  noun: string;
  icon: IconSvgElement;
  choices: readonly Choice<string>[];
  selected: readonly Choice<string>[];
  isSelected: (value: string) => boolean;
  toggle: (value: string) => void;
}

interface SectionInput<Value extends string> {
  label: string;
  noun: string;
  icon: IconSvgElement;
  choices: readonly Choice<Value>[];
  selected: readonly Value[];
  set: (values: readonly Value[]) => void;
}

function section<Value extends string>({
  label,
  noun,
  icon,
  choices,
  selected,
  set,
}: SectionInput<Value>): FilterSection {
  return {
    label,
    noun,
    icon,
    choices,
    selected: choices.filter(({ value }) => selected.includes(value)),
    isSelected: (value) => selected.some((known) => known === value),
    toggle: (value) => {
      const choice = choices.find((known) => known.value === value);
      if (choice) set(toggleValue(selected, choice.value));
    },
  };
}

interface Props {
  filters: ModelFilters;
  providers: readonly Provider[];
  makers: readonly Brand[];
  onChange: (filters: ModelFilters) => void;
}

function filterSections({ filters, providers, makers, onChange }: Props) {
  return [
    section({
      label: "Provider",
      noun: "providers",
      icon: Plug01Icon,
      choices: providers.map(({ id, name }) => ({ value: id, label: name, brand: { id, name } })),
      selected: filters.providers,
      set: (values) => onChange({ ...filters, providers: values }),
    }),
    section({
      label: "Capability",
      noun: "capabilities",
      icon: AiBrain03Icon,
      choices: Capability.literals.map((value) => ({ value, label: capabilityLabels[value] })),
      selected: filters.capabilities,
      set: (values) => onChange({ ...filters, capabilities: values }),
    }),
    section({
      label: "Cost",
      noun: "costs",
      icon: Coins01Icon,
      choices: costKinds.map((value) => ({ value, label: costLabels[value] })),
      selected: filters.costs,
      set: (values) => onChange({ ...filters, costs: values }),
    }),
    section({
      label: "Maker",
      noun: "makers",
      icon: Building03Icon,
      choices: makers.map((brand) => ({ value: brand.id, label: brand.name, brand })),
      selected: filters.makers,
      set: (values) => onChange({ ...filters, makers: values }),
    }),
  ];
}

function ChoiceLabel({ label, brand }: Choice<string>) {
  return (
    <>
      {brand && <BrandLogo brand={brand} />}
      <span className="truncate">{label}</span>
    </>
  );
}

function summaryOf({ label, noun, selected }: FilterSection) {
  const values =
    selected.length > summaryLimit
      ? `${selected.length} ${noun}`
      : selected.map((choice) => choice.label).join(", ");
  return `${label}: ${values}`;
}

interface PanelProps extends Props {
  resultCount: number;
  onDone: () => void;
}

export function ModelFilterPanel({ resultCount, onDone, ...props }: PanelProps) {
  const hasFilters = countFilters(props.filters) > 0;

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex h-10 shrink-0 items-center gap-1 border-b border-edge px-1.5">
        <IconButton aria-label="Back to models" onClick={onDone}>
          <HugeiconsIcon icon={ArrowLeft01Icon} />
        </IconButton>
        <h2 className="font-medium">Filters</h2>
        {hasFilters && (
          <Button variant="ghost" className="ml-auto" onClick={() => props.onChange(noFilters)}>
            Clear
          </Button>
        )}
      </header>
      <ScrollArea className="flex-1" contentClassName="grid gap-5 p-3">
        {filterSections(props).map(({ label, icon, choices, isSelected, toggle }) => (
          <section key={label} aria-label={label} className="grid gap-1">
            <h3 className="flex items-center gap-2 px-2 text-muted">
              <HugeiconsIcon icon={icon} className="size-4" />
              {label}
            </h3>
            <div className="grid grid-cols-2 gap-0.5">
              {choices.map((choice) => (
                <button
                  key={choice.value}
                  type="button"
                  aria-pressed={isSelected(choice.value)}
                  className="interactive-quiet inner-rounded-1.5 flex h-8 min-w-0 items-center gap-2 px-2 text-left aria-pressed:text-foreground"
                  onClick={() => toggle(choice.value)}
                >
                  <SelectionTick isSelected={isSelected(choice.value)} />
                  <ChoiceLabel {...choice} />
                </button>
              ))}
            </div>
          </section>
        ))}
      </ScrollArea>
      <footer className="flex shrink-0 justify-end border-t border-edge p-2">
        <Button onClick={onDone}>
          Show {resultCount} {resultCount === 1 ? "model" : "models"}
        </Button>
      </footer>
    </div>
  );
}

interface SummaryProps extends Props {
  onEdit: () => void;
}

export function ModelFilterSummary({ onEdit, ...props }: SummaryProps) {
  const active = filterSections(props).filter(({ selected }) => selected.length > 0);
  if (active.length === 0) return null;

  return (
    <div className="flex h-10 shrink-0 items-center gap-1 border-b border-edge pr-1.5 pl-1.5">
      <button
        type="button"
        className="interactive-quiet inner-rounded-1.5 h-7 min-w-0 flex-1 truncate px-2 text-left"
        onClick={onEdit}
      >
        {active.map(summaryOf).join(" · ")}
      </button>
      <Button variant="ghost" onClick={() => props.onChange(noFilters)}>
        Clear
      </Button>
    </div>
  );
}
