import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu } from "@jaquelene/ui/menu";
import { type Brand, Capability, type Provider } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { menuTick } from "#renderer/menu-tick.tsx";
import { abilityLabels } from "#renderer/models/format-model.ts";
import {
  costKinds,
  costLabels,
  countFilters,
  type ModelFilters,
  noFilters,
} from "#renderer/models/model-filters.ts";
import { toggleValue } from "#renderer/toggle-value.ts";

interface Choice<Value extends string> {
  value: Value;
  label: string;
  brand?: Brand;
}

interface FilterSection {
  label: string;
  choices: readonly Choice<string>[];
  isSelected: (value: string) => boolean;
  toggle: (value: string) => void;
}

function section<Value extends string>(
  label: string,
  choices: readonly Choice<Value>[],
  selected: readonly Value[],
  set: (values: readonly Value[]) => void,
): FilterSection {
  return {
    label,
    choices,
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
    section(
      "Provider",
      providers.map(({ id, name }) => ({ value: id, label: name, brand: { id, name } })),
      filters.providers,
      (values) => onChange({ ...filters, providers: values }),
    ),
    section(
      "Can",
      Capability.literals.map((value) => ({ value, label: abilityLabels[value] })),
      filters.abilities,
      (values) => onChange({ ...filters, abilities: values }),
    ),
    section(
      "Cost",
      costKinds.map((value) => ({ value, label: costLabels[value] })),
      filters.costs,
      (values) => onChange({ ...filters, costs: values }),
    ),
    section(
      "Maker",
      makers.map((brand) => ({ value: brand.id, label: brand.name, brand })),
      filters.makers,
      (values) => onChange({ ...filters, makers: values }),
    ),
  ];
}

function ChoiceLabel({ label, brand }: Choice<string>) {
  return (
    <>
      {brand && <BrandLogo brand={brand} />}
      {label}
    </>
  );
}

export function ModelFilterMenu(props: Props) {
  const sections = filterSections(props);
  const count = countFilters(props.filters);

  return (
    <Menu.Root>
      <Menu.Trigger className="interactive-quiet flex h-7 shrink-0 items-center gap-1.5 rounded-lg px-2">
        <HugeiconsIcon icon={FilterHorizontalIcon} className="size-4" />
        Filter
        {count > 0 && (
          <span className="rounded-full bg-accent px-1.5 text-xs leading-4 font-medium text-on-accent tabular-nums">
            {count}
          </span>
        )}
      </Menu.Trigger>
      <Menu.Content align="end">
        {sections.map(({ label, choices, isSelected, toggle }) => (
          <Menu.SubmenuRoot key={label}>
            <Menu.SubmenuTrigger>
              {label}
              <HugeiconsIcon icon={ArrowRight01Icon} className="ml-auto" />
            </Menu.SubmenuTrigger>
            <Menu.Content className="max-h-80 overflow-y-auto">
              {choices.map((choice) => (
                <Menu.CheckboxItem
                  key={choice.value}
                  checked={isSelected(choice.value)}
                  indicator={menuTick}
                  onCheckedChange={() => toggle(choice.value)}
                >
                  <ChoiceLabel {...choice} />
                </Menu.CheckboxItem>
              ))}
            </Menu.Content>
          </Menu.SubmenuRoot>
        ))}
      </Menu.Content>
    </Menu.Root>
  );
}

export function ModelFilterChips(props: Props) {
  const sections = filterSections(props);
  const active = sections.flatMap(({ label, choices, isSelected, toggle }) =>
    choices
      .filter(({ value }) => isSelected(value))
      .map((choice) => ({ key: `${label}:${choice.value}`, choice, toggle })),
  );
  if (active.length === 0) return null;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-edge px-2.5 py-2">
      {active.map(({ key, choice, toggle }) => (
        <span
          key={key}
          className="flex h-6 items-center gap-1.5 rounded-full bg-fill pr-0.5 pl-2.5 text-sm"
        >
          <ChoiceLabel {...choice} />
          <button
            type="button"
            aria-label={`Remove ${choice.label}`}
            className="interactive-quiet grid size-5 place-items-center rounded-full"
            onClick={() => toggle(choice.value)}
          >
            <HugeiconsIcon icon={Cancel01Icon} className="size-3" />
          </button>
        </span>
      ))}
      <button
        type="button"
        className="interactive-quiet h-6 rounded-full px-2 text-sm"
        onClick={() => props.onChange(noFilters)}
      >
        Clear
      </button>
    </div>
  );
}
