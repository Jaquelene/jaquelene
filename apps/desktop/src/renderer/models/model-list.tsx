import { ScrollArea } from "@jaquelene/ui/scroll-area";
import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import { type KeyboardEvent, type RefObject, useEffect, useId, useRef, useState } from "react";
import type { Model, ModelChoice } from "#bridge/providers.ts";
import { useFavoriteModels } from "#renderer/models/favorite-models.ts";
import { formatModelDetails } from "#renderer/models/format-model.ts";
import { isSameModel, type ModelOption } from "#renderer/models/model-choice.ts";
import { ModelRow } from "#renderer/models/model-row.tsx";

const rowHeight = 32;
const listPadding = 6;

interface Props {
  name: string;
  options: readonly ModelOption[];
  selected: ModelOption | undefined;
  emptyMessage: string;
  showsEffort?: boolean;
  searchRef: RefObject<HTMLInputElement | null>;
  getShortcut?: (choice: ModelChoice) => string | undefined;
  onChoose: (choice: ModelChoice) => void;
}

function matches({ model }: ModelOption, words: readonly string[]) {
  const text = `${model.maker.name} ${model.name} ${model.id}`.toLowerCase();
  return words.every((word) => text.includes(word));
}

export function ModelList({
  name,
  options,
  selected,
  emptyMessage,
  showsEffort = false,
  searchRef,
  getShortcut,
  onChoose,
}: Props) {
  const listId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const { isFavorite, toggle } = useFavoriteModels();
  const [search, setSearch] = useState("");
  const [highlighted, setHighlighted] = useState(selected?.choice);

  const words = search.toLowerCase().split(/\s+/);
  const results = options.filter((option) => matches(option, words));
  const highlightedIndex = Math.max(
    0,
    results.findIndex(({ choice }) => highlighted && isSameModel(choice, highlighted)),
  );
  const [initialIndex] = useState(highlightedIndex);
  const highlightedOption = results[highlightedIndex];
  const getOptionId = (index: number) => `${listId}-${index}`;

  const virtualizer = useVirtualizer({
    count: results.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => rowHeight,
    paddingStart: listPadding,
    paddingEnd: listPadding,
    scrollPaddingStart: listPadding,
    scrollPaddingEnd: listPadding,
    overscan: 8,
    rangeExtractor: (range) => {
      const indexes = new Set([...defaultRangeExtractor(range), highlightedIndex]);
      return [...indexes].sort((a, b) => a - b);
    },
  });

  useEffect(
    () => virtualizer.scrollToIndex(initialIndex, { align: "center" }),
    [virtualizer, initialIndex],
  );

  function changeSearch(value: string) {
    setSearch(value);
    setHighlighted(undefined);
    virtualizer.scrollToOffset(0);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing || results.length === 0) return;

    if (event.key === "Enter" && event.target === searchRef.current) {
      event.preventDefault();
      if (highlightedOption) onChoose(highlightedOption.choice);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = (highlightedIndex + step + results.length) % results.length;
      setHighlighted(results[nextIndex]?.choice);
      virtualizer.scrollToIndex(nextIndex);
      searchRef.current?.focus();
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col" onKeyDown={handleKeyDown}>
      <input
        ref={searchRef}
        autoFocus
        type="search"
        role="combobox"
        aria-label={`Search ${name}`}
        aria-autocomplete="list"
        aria-expanded
        aria-controls={listId}
        aria-activedescendant={highlightedOption && getOptionId(highlightedIndex)}
        className="h-10 shrink-0 appearance-none border-b border-edge bg-transparent px-3.5 outline-none"
        placeholder={`Search ${name}…`}
        value={search}
        onChange={(event) => changeSearch(event.currentTarget.value)}
      />
      <ScrollArea ref={scroller} tabIndex={-1} className="flex-1">
        {results.length === 0 && (
          <p className="px-3.5 py-3 text-muted">{search ? "No models found" : emptyMessage}</p>
        )}
        <div
          id={listId}
          role="listbox"
          aria-label={name}
          className="relative"
          style={{ height: results.length === 0 ? 0 : virtualizer.getTotalSize() }}
          onMouseDown={(event) => event.preventDefault()}
        >
          {virtualizer.getVirtualItems().map(({ index, start, size }) => {
            const option = results[index];
            if (!option) return null;
            const { choice } = option;
            return (
              <div
                key={`${choice.provider}/${choice.model}`}
                role="presentation"
                className="absolute inset-x-1.5 top-0"
                style={{ height: size, transform: `translateY(${start}px)` }}
              >
                <ModelRow
                  id={getOptionId(index)}
                  option={option}
                  showsEffort={showsEffort}
                  shortcut={getShortcut?.(choice)}
                  isSelected={selected !== undefined && isSameModel(selected.choice, choice)}
                  isHighlighted={index === highlightedIndex}
                  isFavorite={isFavorite(choice)}
                  onHighlight={() => setHighlighted(choice)}
                  onChoose={() => onChoose(choice)}
                  onToggleFavorite={() => toggle(choice)}
                />
              </div>
            );
          })}
        </div>
      </ScrollArea>
      {highlightedOption && <ModelDetails model={highlightedOption.model} />}
    </div>
  );
}

function ModelDetails({ model }: { model: Model }) {
  return (
    <footer className="flex h-10 shrink-0 items-center justify-between gap-4 border-t border-edge px-3.5 text-muted">
      <span className="truncate">
        {model.capabilities.includes("agent")
          ? `${model.maker.name} · Runs its own agent`
          : model.maker.name}
      </span>
      <span className="shrink-0 tabular-nums">{formatModelDetails(model)}</span>
    </footer>
  );
}
