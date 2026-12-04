import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Menu } from "@jaquelene/ui/menu";
import { useState } from "react";
import { ChoiceLabel } from "#renderer/images/filters/choice-label.tsx";
import { type Choice, type FacetKey, facetKeys, facetOf } from "#renderer/images/filters/facets.ts";
import { type Filter, newRule } from "#renderer/images/filters/filter.ts";
import { search } from "#renderer/search.ts";

interface AddProps {
  onAdd: (facetKey: FacetKey, value: string) => void;
}

function ChoiceItems({
  facetKey,
  choices,
  onAdd,
}: AddProps & {
  facetKey: FacetKey;
  choices: readonly Choice[];
}) {
  return choices.map((choice) => (
    <Menu.Item key={choice.value} onClick={() => onAdd(facetKey, choice.value)}>
      <ChoiceLabel {...choice} />
    </Menu.Item>
  ));
}

function FacetMenus({ keys, onAdd }: AddProps & { keys: readonly FacetKey[] }) {
  return keys.map((key) => {
    const { icon, label, choices } = facetOf(key);
    return (
      <Menu.SubmenuRoot key={key}>
        <Menu.SubmenuTrigger label={label}>
          <HugeiconsIcon icon={icon} />
          {label}
          <HugeiconsIcon icon={ArrowRight01Icon} className="ml-auto" />
        </Menu.SubmenuTrigger>
        <Menu.Content>
          <ChoiceItems facetKey={key} choices={choices} onAdd={onAdd} />
        </Menu.Content>
      </Menu.SubmenuRoot>
    );
  });
}

function SearchResults({ query, onAdd }: AddProps & { query: string }) {
  const facets = search(
    facetKeys.map((key) => ({ key, label: facetOf(key).label })),
    query,
  ).map(({ key }) => key);
  const matches = facetKeys.flatMap((key) => {
    const choices = search(facetOf(key).choices, query);
    return choices.length > 0 ? [{ key, choices }] : [];
  });
  if (facets.length === 0 && matches.length === 0) return <Menu.Empty>No filters</Menu.Empty>;
  return (
    <>
      <FacetMenus keys={facets} onAdd={onAdd} />
      {matches.map(({ key, choices }) => (
        <Menu.Group key={key}>
          <Menu.GroupLabel>{facetOf(key).label}</Menu.GroupLabel>
          <ChoiceItems facetKey={key} choices={choices} onAdd={onAdd} />
        </Menu.Group>
      ))}
    </>
  );
}

interface Props {
  filter: Filter;
  onChange: (filter: Filter) => void;
  compact: boolean;
}

export function AddFilter({ filter, onChange, compact }: Props) {
  const [query, setQuery] = useState("");
  const trimmed = query.trim();

  function add(facetKey: FacetKey, value: string) {
    onChange([...filter, newRule(facetKey, value)]);
  }

  return (
    <Menu.FilterProvider value={query} onValueChange={setQuery} filter={null} autoHighlight>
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
        <Menu.Content align={compact ? "start" : "end"} className="w-64">
          <Menu.Input aria-label="Filter by" placeholder="Filter by…" />
          <Menu.List>
            {trimmed ? (
              <SearchResults query={trimmed} onAdd={add} />
            ) : (
              <FacetMenus keys={facetKeys} onAdd={add} />
            )}
          </Menu.List>
        </Menu.Content>
      </Menu.Root>
    </Menu.FilterProvider>
  );
}
