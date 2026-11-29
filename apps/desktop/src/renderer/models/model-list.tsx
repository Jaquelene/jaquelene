import { useVirtualizer } from "@tanstack/react-virtual";
import {
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { ModelChoice } from "#bridge/providers.ts";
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
  renderHint: (option: ModelOption) => ReactNode;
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
  renderHint,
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
        className="h-10 shrink-0 appearance-none border-b border-edge bg-transparent px-3.5 outline-none placeholder:text-muted"
        placeholder={`Search ${name}…`}
        value={search}
        onChange={(event) => changeSearch(event.currentTarget.value)}
      />
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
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
                  hint={renderHint(option)}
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
      </div>
      {highlightedOption && <ModelDetails option={highlightedOption} />}
    </div>
  );
}

function ModelDetails({ option: { provider, model } }: { option: ModelOption }) {
  return (
    <footer className="flex h-10 shrink-0 items-center justify-between gap-4 border-t border-edge px-3.5 text-muted">
      <span className="truncate">
        {model.maker.id === provider.id
          ? provider.name
          : `${model.maker.name} via ${provider.name}`}
      </span>
      <span className="shrink-0 tabular-nums">{formatModelDetails(model)}</span>
    </footer>
  );
}
