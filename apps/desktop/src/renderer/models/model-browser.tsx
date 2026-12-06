import CancelCircleIcon from "@hugeicons-pro/core-stroke-rounded/CancelCircleIcon";
import Search01Icon from "@hugeicons-pro/core-stroke-rounded/Search01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import { Link } from "@tanstack/react-router";
import { defaultRangeExtractor } from "@tanstack/react-virtual";
import {
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type Brand,
  isSameModel,
  type ModelChoice,
  type ModelsState,
  popularityRanked,
  type Provider,
  type ProviderId,
} from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { arrowStep, wrapIndex } from "#renderer/list-step.ts";
import { capabilitiesOf, capabilityLooks } from "#renderer/models/capabilities.ts";
import { useFavoriteModels } from "#renderer/models/favorite-models.ts";
import { useFavoriteShortcutLabels } from "#renderer/models/favorite-shortcuts.ts";
import { describeContext, describeCost } from "#renderer/models/format-model.ts";
import { IconHint } from "#renderer/models/icon-hint.tsx";
import { createOption, findOption, type ModelOption } from "#renderer/models/model-choice.ts";
import { ModelFilterChips, ModelFilterMenu } from "#renderer/models/model-filter-menu.tsx";
import {
  countFilters,
  keepAvailable,
  matchesFilters,
  noFilters,
  searchOptions,
  useSavedFilters,
} from "#renderer/models/model-filters.ts";
import { ModelRow } from "#renderer/models/model-row.tsx";
import { getRecentModels } from "#renderer/models/recent-models.ts";
import { providerSettingsPath } from "#renderer/providers/providers.ts";
import { useVirtualList } from "#renderer/use-virtual-list.ts";

const groupSize = 8;
const rowHeight = 32;
const headingHeight = 30;
const listPadding = 6;
const rowGap = 2;

type Item =
  | { _tag: "Heading"; key: string; label: string }
  | {
      _tag: "Option";
      key: string;
      option: ModelOption;
      showsEffort: boolean;
      showsShortcut: boolean;
      showsProvider: boolean;
    }
  | { _tag: "More"; key: string; providerId: ProviderId; count: number }
  | { _tag: "Connect"; key: string; provider: Provider };

type OptionItem = Extract<Item, { _tag: "Option" }>;

function isOption(item: Item | undefined): item is OptionItem {
  return item?._tag === "Option";
}

function optionsOf(provider: Provider, effort: ModelChoice["effort"]) {
  return provider.models._tag === "Ready"
    ? provider.models.models.map((model) => createOption(provider, model, effort))
    : [];
}

function distinct(brands: readonly Brand[]) {
  return [...new Map(brands.map((brand) => [brand.id, brand])).values()];
}

type Section = "favorites" | "recent" | "results" | Provider["id"];

function optionItem(section: Section, option: ModelOption): OptionItem {
  const { provider, model } = option.choice;
  const isPinned = section === "favorites" || section === "recent";
  return {
    _tag: "Option",
    key: `${section}:${provider}/${model}`,
    option,
    showsEffort: isPinned,
    showsShortcut: section === "favorites",
    showsProvider: section !== provider,
  };
}

interface BrowseInput {
  providers: readonly Provider[];
  favorites: readonly ModelChoice[];
  recents: readonly ModelChoice[];
  expanded: ReadonlySet<ProviderId>;
  effort: ModelChoice["effort"];
}

function pinnedItems(
  section: "favorites" | "recent",
  label: string,
  providers: readonly Provider[],
  choices: readonly ModelChoice[],
): Item[] {
  const options = choices.flatMap((choice) => findOption(providers, choice) ?? []);
  if (options.length === 0) return [];
  return [
    { _tag: "Heading", key: `heading:${section}`, label },
    ...options.map((option) => optionItem(section, option)),
  ];
}

function browseItems({ providers, favorites, recents, expanded, effort }: BrowseInput): Item[] {
  const items: Item[] = [
    ...pinnedItems("favorites", "Favorites", providers, favorites),
    ...pinnedItems("recent", "Recent", providers, recents),
  ];
  for (const provider of providers) {
    const options = optionsOf(provider, effort);
    if (options.length === 0) continue;
    const isCut = !expanded.has(provider.id) && options.length > groupSize;
    const shown = isCut ? options.slice(0, groupSize) : options;
    const label =
      isCut && popularityRanked.has(provider.id)
        ? `${provider.name} · Most popular`
        : provider.name;
    items.push({ _tag: "Heading", key: `heading:${provider.id}`, label });
    items.push(...shown.map((option) => optionItem(provider.id, option)));
    if (isCut) {
      items.push({
        _tag: "More",
        key: `more:${provider.id}`,
        providerId: provider.id,
        count: options.length,
      });
    }
  }
  const unready = providers.filter(({ models }) => models._tag !== "Ready");
  if (unready.length > 0) {
    items.push({ _tag: "Heading", key: "heading:connect", label: "Connect more" });
    items.push(
      ...unready.map((provider): Item => ({
        _tag: "Connect",
        key: `connect:${provider.id}`,
        provider,
      })),
    );
  }
  return items;
}

function resultItems(results: readonly ModelOption[]): Item[] {
  if (results.length === 0) return [];
  const label = `${results.length} ${results.length === 1 ? "model" : "models"}`;
  return [
    { _tag: "Heading", key: "heading:results", label },
    ...results.map((option) => optionItem("results", option)),
  ];
}

interface Props {
  providers: readonly Provider[];
  selected: ModelOption | undefined;
  searchRef: RefObject<HTMLInputElement | null>;
  aside: ReactNode;
  onChoose: (choice: ModelChoice) => void;
  onConfirm: (choice: ModelChoice) => void;
}

export function ModelBrowser({
  providers,
  selected,
  searchRef,
  aside,
  onChoose,
  onConfirm,
}: Props) {
  const listId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const { favorites, isFavorite, toggle } = useFavoriteModels();
  const getShortcut = useFavoriteShortcutLabels(providers);
  const [initialFavorites] = useState(favorites);
  const [initialRecents] = useState(() => {
    const listed = selected ? [...favorites, selected.choice] : favorites;
    return getRecentModels().filter(
      (recent) => !listed.some((other) => isSameModel(other, recent)),
    );
  });
  const [search, setSearch] = useState("");
  const [savedFilters, setFilters] = useSavedFilters();
  const [expanded, setExpanded] = useState<ReadonlySet<ProviderId>>(new Set());
  const effort = selected?.choice.effort ?? null;
  const all = useMemo(
    () => providers.flatMap((provider) => optionsOf(provider, effort)),
    [providers, effort],
  );
  const brands = useMemo(
    () => ({
      providers: distinct(all.map(({ provider }) => provider)),
      makers: distinct(all.map(({ model }) => model.maker)).sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
    }),
    [all],
  );
  const filters = useMemo(() => keepAvailable(savedFilters, brands), [savedFilters, brands]);

  const items = useMemo(
    () =>
      search.trim() !== "" || countFilters(filters) > 0
        ? resultItems(
            searchOptions(
              all.filter((option) => matchesFilters(option, filters)),
              search,
            ),
          )
        : browseItems({
            providers,
            favorites: initialFavorites,
            recents: initialRecents,
            expanded,
            effort,
          }),
    [all, search, filters, providers, initialFavorites, initialRecents, expanded, effort],
  );

  const [highlightedKey, setHighlightedKey] = useState(
    () =>
      items.find(
        (item) => isOption(item) && selected && isSameModel(item.option.choice, selected.choice),
      )?.key,
  );
  const foundIndex = items.findIndex((item) => item.key === highlightedKey);
  const highlightedIndex = foundIndex >= 0 ? foundIndex : items.findIndex(isOption);
  const highlighted = items[highlightedIndex];
  const highlightedOption = isOption(highlighted) ? highlighted.option : undefined;
  const [initialIndex] = useState(highlightedIndex);
  const getOptionId = (index: number) => `${listId}-${index}`;

  const { virtualItems, totalSize, scrollToIndex, scrollToOffset } = useVirtualList({
    count: items.length,
    getScrollElement: () => scroller.current,
    estimateSize: (index) => (items[index]?._tag === "Heading" ? headingHeight : rowHeight),
    getItemKey: (index) => items[index]?.key ?? index,
    paddingStart: listPadding,
    paddingEnd: listPadding,
    scrollPaddingStart: listPadding + headingHeight,
    scrollPaddingEnd: listPadding,
    gap: rowGap,
    overscan: 8,
    rangeExtractor: (range) => {
      const indexes = new Set([...defaultRangeExtractor(range), Math.max(0, highlightedIndex)]);
      return [...indexes].sort((a, b) => a - b);
    },
  });

  useEffect(() => {
    if (initialIndex >= 0) scrollToIndex(initialIndex, { align: "center" });
  }, [scrollToIndex, initialIndex]);

  function narrow(change: () => void) {
    change();
    setHighlightedKey(undefined);
    scrollToOffset(0);
  }

  function step(direction: 1 | -1) {
    const optionIndexes = items.flatMap((item, index) => (isOption(item) ? [index] : []));
    if (optionIndexes.length === 0) return;
    const position = optionIndexes.indexOf(highlightedIndex);
    const next = optionIndexes[wrapIndex(position + direction, optionIndexes.length)] ?? 0;
    setHighlightedKey(items[next]?.key);
    scrollToIndex(next);
    searchRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent) {
    const { target, currentTarget } = event;
    if (event.nativeEvent.isComposing || !(target instanceof Element)) return;
    const isInList = target === searchRef.current || target.closest('[role="listbox"]') !== null;
    if (!currentTarget.contains(target) || !isInList) return;
    if (event.key === "Enter" && target === searchRef.current) {
      event.preventDefault();
      if (highlightedOption) onConfirm(highlightedOption.choice);
    } else {
      const direction = arrowStep(event.key);
      if (direction === undefined) return;
      event.preventDefault();
      step(direction);
    }
  }

  const clearLabel = describeClear(search !== "", countFilters(filters) > 0);
  const filterProps = {
    filters,
    ...brands,
    returnFocus: searchRef,
    onChange: (next: typeof filters) => narrow(() => setFilters(next)),
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col" onKeyDown={handleKeyDown}>
      <div className="flex h-14 shrink-0 items-center gap-3 pr-3 pl-5">
        <HugeiconsIcon icon={Search01Icon} className="size-4.5 shrink-0 text-muted" />
        <input
          ref={searchRef}
          autoFocus
          type="text"
          role="combobox"
          aria-label="Search models"
          aria-autocomplete="list"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={highlightedOption && getOptionId(highlightedIndex)}
          className="h-full min-w-0 flex-1 appearance-none bg-transparent outline-none"
          placeholder="Search…"
          value={search}
          onChange={(event) => {
            const { value } = event.currentTarget;
            narrow(() => setSearch(value));
          }}
        />
        {clearLabel && (
          <TooltipButton
            label={clearLabel}
            onClick={() => {
              narrow(() => {
                setSearch("");
                setFilters(noFilters);
              });
              searchRef.current?.focus();
            }}
          >
            <HugeiconsIcon icon={CancelCircleIcon} />
          </TooltipButton>
        )}
        <ModelFilterMenu {...filterProps} />
      </div>
      <ModelFilterChips {...filterProps} />
      <div className="flex min-h-0 flex-1 gap-1.5 px-1.5 pb-1.5">
        <div className="surface-panel outer-rounded-xl flex min-w-0 flex-1 flex-col overflow-hidden">
          <ScrollArea ref={scroller} tabIndex={-1} className="flex-1">
            {items.length === 0 && <p className="px-3.5 py-3 text-muted">No models match</p>}
            <div
              id={listId}
              role="listbox"
              aria-label="Models"
              className="relative"
              style={{ height: items.length === 0 ? 0 : totalSize }}
              onMouseDown={(event) => event.preventDefault()}
            >
              {virtualItems.map(({ index, key, start, size }) => {
                const item = items[index];
                if (!item) return null;
                return (
                  <div
                    key={key}
                    role="presentation"
                    className="absolute inset-x-1.5 top-0"
                    style={{ height: size, transform: `translateY(${start}px)` }}
                  >
                    {item._tag === "Heading" && (
                      <div className="flex h-full items-end px-2 pb-1 text-xs font-medium text-muted">
                        {item.label}
                      </div>
                    )}
                    {item._tag === "Connect" && <ConnectRow provider={item.provider} />}
                    {item._tag === "More" && (
                      <button
                        type="button"
                        className="interactive-quiet inner-rounded-1.5 h-full w-full pl-8 text-left"
                        onClick={() =>
                          setExpanded((current) => new Set([...current, item.providerId]))
                        }
                      >
                        Show all {item.count}
                      </button>
                    )}
                    {item._tag === "Option" && (
                      <ModelRow
                        id={getOptionId(index)}
                        option={item.option}
                        showsEffort={item.showsEffort}
                        showsProvider={item.showsProvider}
                        shortcut={item.showsShortcut ? getShortcut(item.option.choice) : undefined}
                        isSelected={
                          selected !== undefined && isSameModel(selected.choice, item.option.choice)
                        }
                        isHighlighted={index === highlightedIndex}
                        isFavorite={isFavorite(item.option.choice)}
                        onHighlight={() => setHighlightedKey(item.key)}
                        onChoose={() => onChoose(item.option.choice)}
                        onToggleFavorite={() => toggle(item.option.choice)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
          {highlightedOption && <ModelDetails option={highlightedOption} />}
        </div>
        {aside}
      </div>
    </div>
  );
}

function describeClear(hasSearch: boolean, hasFilters: boolean) {
  if (hasSearch && hasFilters) return "Clear search and filters";
  if (hasSearch) return "Clear search";
  return hasFilters ? "Clear filters" : undefined;
}

export function hasAnyModels(providers: readonly Provider[]) {
  return providers.some(({ models }) => models._tag === "Ready" && models.models.length > 0);
}

const connectLabels: Record<Exclude<ModelsState["_tag"], "Ready">, string> = {
  Loading: "Loading…",
  ActionNeeded: "Connect",
  Failed: "Settings",
};

function ConnectRow({ provider }: { provider: Provider }) {
  const { models } = provider;
  return (
    <div className="flex h-full items-center gap-2 pr-1 pl-2">
      <BrandLogo brand={provider} />
      <span className="min-w-0 flex-1 truncate">{provider.name}</span>
      {models._tag === "Ready" ? null : models._tag === "Loading" ? (
        <span className="text-muted shimmer-text">{connectLabels.Loading}</span>
      ) : (
        <Button nativeButton={false} render={<Link to={providerSettingsPath(provider.id)} />}>
          {connectLabels[models._tag]}
        </Button>
      )}
    </div>
  );
}

export function NoModels({ providers }: { providers: readonly Provider[] }) {
  return (
    <div className="grid p-1.5">
      <p className="px-2 pt-1.5 pb-2 font-medium">Connect a provider</p>
      {providers.map((provider) => (
        <div key={provider.id} className="h-9">
          <ConnectRow provider={provider} />
        </div>
      ))}
    </div>
  );
}

function ModelDetails({ option: { model } }: { option: ModelOption }) {
  const facts = [describeContext(model), describeCost(model)].filter((fact) => fact !== undefined);
  return (
    <footer className="grid shrink-0 gap-0.5 px-3.5 py-2.5">
      <p className="flex min-w-0 items-center gap-2">
        <BrandLogo brand={model.maker} />
        <span className="truncate font-medium">{model.name}</span>
        <span className="ml-auto flex shrink-0 gap-2.5 pl-2 text-muted">
          {capabilitiesOf(model).map((capability) => {
            const { label, icon } = capabilityLooks[capability];
            return (
              <IconHint key={capability} label={label}>
                <HugeiconsIcon icon={icon} className="size-3.5" />
              </IconHint>
            );
          })}
        </span>
      </p>
      <p className="truncate text-muted tabular-nums">{facts.join(" · ")}</p>
    </footer>
  );
}
