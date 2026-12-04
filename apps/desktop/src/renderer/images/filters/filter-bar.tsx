import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { FilterChip } from "@jaquelene/ui/filter-chip";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Menu } from "@jaquelene/ui/menu";
import { useState } from "react";
import {
  type Choice,
  type Facet,
  facetKeys,
  facetOf,
  labelOf,
} from "#renderer/images/filters/facets.ts";
import {
  type Filter,
  newRule,
  otherJoin,
  replaceAt,
  type Rule,
  toggleValue,
} from "#renderer/images/filters/filter.ts";

const summaryLimit = 2;

interface FilterProps {
  filter: Filter;
  onChange: (filter: Filter) => void;
}

function ChoiceLabel({ icon, label }: Choice) {
  return (
    <>
      {icon && <HugeiconsIcon icon={icon} />}
      <span className="truncate">{label}</span>
    </>
  );
}

const checkmark = (
  <span className="ml-auto grid size-4 place-items-center pl-4">
    <HugeiconsIcon icon={Tick02Icon} className="text-foreground" />
  </span>
);

export function AddFilter({ filter, onChange, compact }: FilterProps & { compact: boolean }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          compact ? (
            <IconButton aria-label="Add filter" />
          ) : (
            <Button variant="ghost" className="shrink-0 interactive-quiet" />
          )
        }
      >
        {compact ? (
          <HugeiconsIcon icon={Add01Icon} />
        ) : (
          <>
            <HugeiconsIcon icon={FilterHorizontalIcon} />
            Filter
          </>
        )}
      </Menu.Trigger>
      <Menu.Content align={compact ? "start" : "end"}>
        {facetKeys.map((key) => {
          const facet = facetOf(key);
          return (
            <Menu.SubmenuRoot key={key}>
              <Menu.SubmenuTrigger>
                <HugeiconsIcon icon={facet.icon} />
                {facet.label}
                <HugeiconsIcon icon={ArrowRight01Icon} className="ml-auto" />
              </Menu.SubmenuTrigger>
              <Menu.Content>
                {facet.choices.map((choice) => (
                  <Menu.Item
                    key={choice.value}
                    onClick={() => onChange([...filter, newRule(key, choice.value)])}
                  >
                    <ChoiceLabel {...choice} />
                  </Menu.Item>
                ))}
              </Menu.Content>
            </Menu.SubmenuRoot>
          );
        })}
      </Menu.Content>
    </Menu.Root>
  );
}

function operatorOf(negated: boolean, count: number) {
  if (negated) return count > 1 ? "is none of" : "is not";
  return count > 1 ? "is any of" : "is";
}

function summaryOf(facet: Facet, values: readonly string[]) {
  if (values.length > summaryLimit) return `${values.length} ${facet.noun}`;
  return values.map((value) => labelOf(facet, value)).join(", ");
}

interface RuleProps {
  rule: Rule;
  onChange: (rule: Rule | null) => void;
}

function RuleValues({
  facet,
  selected,
  onSelect,
}: {
  facet: Facet;
  selected: readonly string[];
  onSelect: (values: readonly string[]) => void;
}) {
  if (!facet.multiple) {
    return (
      <Menu.RadioGroup value={selected[0] ?? null} onValueChange={(value) => onSelect([value])}>
        {facet.choices.map((choice) => (
          <Menu.RadioItem key={choice.value} value={choice.value} closeOnClick>
            <ChoiceLabel {...choice} />
            <Menu.RadioItemIndicator render={checkmark} />
          </Menu.RadioItem>
        ))}
      </Menu.RadioGroup>
    );
  }
  return facet.choices.map((choice) => (
    <Menu.CheckboxItem
      key={choice.value}
      checked={selected.includes(choice.value)}
      onCheckedChange={() => onSelect(toggleValue(selected, choice.value))}
    >
      <ChoiceLabel {...choice} />
      <Menu.CheckboxItemIndicator render={checkmark} />
    </Menu.CheckboxItem>
  ));
}

function RuleChip({ rule, onChange }: RuleProps) {
  const facet = facetOf(rule.facet);
  const [emptied, setEmptied] = useState<Rule>();
  const selected = emptied === rule ? [] : rule.values;

  function select(values: readonly string[]) {
    if (values.length === 0) return setEmptied(rule);
    setEmptied(undefined);
    onChange({ ...rule, values });
  }

  return (
    <FilterChip.Root>
      <FilterChip.Label icon={<HugeiconsIcon icon={facet.icon} />}>{facet.label}</FilterChip.Label>
      <Menu.Root>
        <Menu.Trigger render={<FilterChip.Button className="text-muted" />}>
          {operatorOf(rule.negated, rule.values.length)}
        </Menu.Trigger>
        <Menu.Content>
          <Menu.RadioGroup
            value={rule.negated}
            onValueChange={(negated: boolean) => onChange({ ...rule, negated })}
          >
            <Menu.RadioItem value={false} closeOnClick>
              is
              <Menu.RadioItemIndicator render={checkmark} />
            </Menu.RadioItem>
            <Menu.RadioItem value closeOnClick>
              is not
              <Menu.RadioItemIndicator render={checkmark} />
            </Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Root>
      <Menu.Root onOpenChange={(open) => !open && selected.length === 0 && onChange(null)}>
        <Menu.Trigger render={<FilterChip.Button />}>{summaryOf(facet, rule.values)}</Menu.Trigger>
        <Menu.Content>
          <RuleValues facet={facet} selected={selected} onSelect={select} />
        </Menu.Content>
      </Menu.Root>
      <FilterChip.Remove
        label={facet.label}
        icon={<HugeiconsIcon icon={Cancel01Icon} />}
        onRemove={() => onChange(null)}
      />
    </FilterChip.Root>
  );
}

export function FilterBar({ filter, onChange }: FilterProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-line px-3 py-2">
      {filter.map((rule, index) => (
        <span key={index} className="flex max-w-full items-center gap-1.5">
          {index > 0 && (
            <FilterChip.Join
              aria-label={`Switch to ${otherJoin(rule.join)}`}
              onClick={() => onChange(filter.with(index, { ...rule, join: otherJoin(rule.join) }))}
            >
              {rule.join}
            </FilterChip.Join>
          )}
          <RuleChip rule={rule} onChange={(next) => onChange(replaceAt(filter, index, next))} />
        </span>
      ))}
      <AddFilter filter={filter} onChange={onChange} compact />
      <Button
        variant="ghost"
        className="ml-auto text-sm interactive-quiet"
        onClick={() => onChange([])}
      >
        Clear filters
      </Button>
    </div>
  );
}
