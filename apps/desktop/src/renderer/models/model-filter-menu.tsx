import AiChipIcon from "@hugeicons-pro/core-stroke-rounded/AiChipIcon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Building03Icon from "@hugeicons-pro/core-stroke-rounded/Building03Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import Coins01Icon from "@hugeicons-pro/core-stroke-rounded/Coins01Icon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import Plug01Icon from "@hugeicons-pro/core-stroke-rounded/Plug01Icon";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { FilterChip } from "@jaquelene/ui/filter-chip";
import { Menu } from "@jaquelene/ui/menu";
import { type Brand, Capability, type Provider } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { menuTick } from "#renderer/menu-tick.tsx";
import { capabilityLooks } from "#renderer/models/capabilities.ts";
import {
  costKinds,
  costLabels,
  countFilters,
  type ModelFilters,
  noFilters,
} from "#renderer/models/model-filters.ts";
import { toggleValue } from "#renderer/toggle-value.ts";

const summaryLimit = 2;

interface Choice<Value extends string> {
  value: Value;
  label: string;
  brand?: Brand;
  icon?: IconSvgElement;
}

interface FilterSection {
  label: string;
  noun: string;
  icon: IconSvgElement;
  choices: readonly Choice<string>[];
  selected: readonly Choice<string>[];
  isSelected: (value: string) => boolean;
  toggle: (value: string) => void;
  clear: () => void;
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
    clear: () => set([]),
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
      icon: AiChipIcon,
      choices: Capability.literals.map((value) => ({ value, ...capabilityLooks[value] })),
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

function ChoiceLabel({ label, brand, icon }: Choice<string>) {
  return (
    <>
      {brand && <BrandLogo brand={brand} />}
      {icon && <HugeiconsIcon icon={icon} />}
      {label}
    </>
  );
}

function SectionItems({ choices, isSelected, toggle }: FilterSection) {
  return choices.map((choice) => (
    <Menu.CheckboxItem
      key={choice.value}
      checked={isSelected(choice.value)}
      indicator={menuTick}
      onCheckedChange={() => toggle(choice.value)}
    >
      <ChoiceLabel {...choice} />
    </Menu.CheckboxItem>
  ));
}

function summaryOf({ noun, selected }: FilterSection) {
  if (selected.length > summaryLimit) return `${selected.length} ${noun}`;
  return selected.map(({ label }) => label).join(", ");
}

export function ModelFilterMenu(props: Props) {
  return (
    <>
      {countFilters(props.filters) > 0 && (
        <Button variant="ghost" className="shrink-0" onClick={() => props.onChange(noFilters)}>
          Clear filters
        </Button>
      )}
      <Menu.Root>
        <Menu.Trigger render={<Button variant="ghost" className="shrink-0" />}>
          <HugeiconsIcon icon={FilterHorizontalIcon} />
          Filter
        </Menu.Trigger>
        <Menu.Content align="end">
          {filterSections(props).map((filterSection) => (
            <Menu.SubmenuRoot key={filterSection.label}>
              <Menu.SubmenuTrigger>
                <HugeiconsIcon icon={filterSection.icon} />
                {filterSection.label}
                <HugeiconsIcon icon={ArrowRight01Icon} className="ml-auto" />
              </Menu.SubmenuTrigger>
              <Menu.Content className="max-h-80 overflow-y-auto">
                <SectionItems {...filterSection} />
              </Menu.Content>
            </Menu.SubmenuRoot>
          ))}
        </Menu.Content>
      </Menu.Root>
    </>
  );
}

export function ModelFilterChips(props: Props) {
  const active = filterSections(props).filter(({ selected }) => selected.length > 0);
  if (active.length === 0) return null;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5 px-3 pb-2">
      {active.map((filterSection) => (
        <FilterChip.Root key={filterSection.label}>
          <FilterChip.Label icon={<HugeiconsIcon icon={filterSection.icon} />}>
            {filterSection.label}
          </FilterChip.Label>
          <Menu.Root>
            <Menu.Trigger render={<FilterChip.Button />}>{summaryOf(filterSection)}</Menu.Trigger>
            <Menu.Content className="max-h-80 overflow-y-auto">
              <SectionItems {...filterSection} />
            </Menu.Content>
          </Menu.Root>
          <FilterChip.Remove
            label={filterSection.label}
            icon={<HugeiconsIcon icon={Cancel01Icon} />}
            onRemove={filterSection.clear}
          />
        </FilterChip.Root>
      ))}
    </div>
  );
}
