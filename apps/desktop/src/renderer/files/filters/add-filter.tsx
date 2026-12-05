import Add01Icon from "@hugeicons-pro/core-stroke-rounded/Add01Icon";
import ArrowRight01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowRight01Icon";
import FilterHorizontalIcon from "@hugeicons-pro/core-stroke-rounded/FilterHorizontalIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Menu } from "@jaquelene/ui/menu";
import { useState } from "react";
import { type FacetKey, facetKeys } from "#bridge/file-query.ts";
import { search } from "#bridge/search.ts";
import { ChoiceLabel } from "#renderer/files/filters/choice-label.tsx";
import { type Choice, type Facet, facetOf } from "#renderer/files/filters/facets.ts";
import { type FilterEditor, newRule } from "#renderer/files/filters/filter.ts";
import { useChoicesOf } from "#renderer/files/filters/use-choices.ts";

interface AddProps {
  onAdd: (facetKey: FacetKey, value: string) => void;
  choicesOf: (facet: Facet) => readonly Choice[];
}

function ChoiceItems({
  facetKey,
  choices,
  onAdd,
}: Pick<AddProps, "onAdd"> & {
  facetKey: FacetKey;
  choices: readonly Choice[];
}) {
  return choices.map((choice) => (
    <Menu.Item key={choice.value} onClick={() => onAdd(facetKey, choice.value)}>
      <ChoiceLabel {...choice} />
    </Menu.Item>
  ));
}

function FacetMenus({ keys, onAdd, choicesOf }: AddProps & { keys: readonly FacetKey[] }) {
  return keys.map((key) => {
    const facet = facetOf(key);
    const { icon, label, noun } = facet;
    const choices = choicesOf(facet);
    return (
      <Menu.SubmenuRoot key={key}>
        <Menu.SubmenuTrigger>
          <HugeiconsIcon icon={icon} />
          {label}
          <HugeiconsIcon icon={ArrowRight01Icon} className="ml-auto" />
        </Menu.SubmenuTrigger>
        <Menu.Content>
          {choices.length > 0 ? (
            <ChoiceItems facetKey={key} choices={choices} onAdd={onAdd} />
          ) : (
            <Menu.Empty>No {noun}</Menu.Empty>
          )}
        </Menu.Content>
      </Menu.SubmenuRoot>
    );
  });
}

function SearchResults({ query, ...props }: AddProps & { query: string }) {
  const facets = search(
    facetKeys.map((key) => ({ key, label: facetOf(key).label })),
    query,
  ).map(({ key }) => key);
  const matches = facetKeys.flatMap((key) => {
    const choices = search(props.choicesOf(facetOf(key)), query);
    return choices.length > 0 ? [{ key, choices }] : [];
  });
  if (facets.length === 0 && matches.length === 0) return <Menu.Empty>No filters match</Menu.Empty>;
  return (
    <>
      <FacetMenus keys={facets} {...props} />
      {matches.map(({ key, choices }) => (
        <Menu.Group key={key}>
          <Menu.GroupLabel>{facetOf(key).label}</Menu.GroupLabel>
          <ChoiceItems facetKey={key} choices={choices} onAdd={props.onAdd} />
        </Menu.Group>
      ))}
    </>
  );
}

function FilterOptions({ query, onAdd }: Pick<AddProps, "onAdd"> & { query: string }) {
  const choicesOf = useChoicesOf();
  return query ? (
    <SearchResults query={query} onAdd={onAdd} choicesOf={choicesOf} />
  ) : (
    <FacetMenus keys={facetKeys} onAdd={onAdd} choicesOf={choicesOf} />
  );
}

export function AddFilter({ filter, onChange, compact }: FilterEditor & { compact: boolean }) {
  const [query, setQuery] = useState("");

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
            <FilterOptions query={query.trim()} onAdd={add} />
          </Menu.List>
        </Menu.Content>
      </Menu.Root>
    </Menu.FilterProvider>
  );
}
