import StarIcon from "@hugeicons-pro/core-stroke-rounded/StarIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { type KeyboardEvent, type ReactNode, type Ref, useState } from "react";
import type { ModelChoice, Provider, ProviderId } from "#bridge/providers.ts";
import { useFavoriteModels } from "#renderer/models/favorite-models.ts";
import { effortLabels, formatModelDetails } from "#renderer/models/format-model.ts";
import {
  createOption,
  findOption,
  isSameModel,
  type ModelOption,
} from "#renderer/models/model-choice.ts";
import { ModelRow } from "#renderer/models/model-row.tsx";
import { ProviderModels } from "#renderer/models/provider-models.tsx";
import { ProviderLogo } from "#renderer/providers/provider-logo.tsx";

type View = "favorites" | ProviderId;

interface Props {
  providers: readonly Provider[];
  selected: ModelOption | undefined;
  onChoose: (choice: ModelChoice) => void;
  searchRef: Ref<HTMLInputElement>;
  getFavoriteShortcut: (choice: ModelChoice) => string | undefined;
}

export function ModelBrowser({
  providers,
  selected,
  onChoose,
  searchRef,
  getFavoriteShortcut,
}: Props) {
  const { favorites, isFavorite, toggle } = useFavoriteModels();
  const [initialFavorites] = useState(favorites);
  const [view, setView] = useState<View | undefined>(
    favorites.length > 0 ? "favorites" : selected?.provider.id,
  );
  const [search, setSearch] = useState("");
  const provider =
    view === "favorites" ? undefined : (providers.find(({ id }) => id === view) ?? providers[0]);

  const words = search.toLowerCase().split(/\s+/);
  const matches = ({ model }: ModelOption) => {
    const text = `${model.name} ${model.id}`.toLowerCase();
    return words.every((word) => text.includes(word));
  };

  const favoriteOptions = [
    ...initialFavorites,
    ...favorites.filter(
      (favorite) => !initialFavorites.some((initial) => isSameModel(initial, favorite)),
    ),
  ]
    .flatMap((favorite) => findOption(providers, favorite) ?? [])
    .filter(matches);

  const renderRow = (
    option: ModelOption,
    row: { isSelected: boolean; leading?: ReactNode; effort?: string; details?: ReactNode },
  ) => (
    <ModelRow
      key={`${option.choice.provider}/${option.choice.model}`}
      option={option}
      isFavorite={isFavorite(option.choice)}
      onSelect={() => onChoose(option.choice)}
      onToggleFavorite={() => toggle(option.choice)}
      {...row}
    />
  );

  const renderFavorite = (option: ModelOption) => {
    const { choice } = option;
    const shortcut = getFavoriteShortcut(choice);
    return renderRow(option, {
      isSelected:
        selected !== undefined &&
        isSameModel(selected.choice, choice) &&
        selected.choice.effort === choice.effort,
      leading: <ProviderLogo id={choice.provider} />,
      ...(choice.effort && { effort: effortLabels[choice.effort] }),
      details: shortcut && <Tooltip.Shortcut>{shortcut}</Tooltip.Shortcut>,
    });
  };

  const renderModel = (option: ModelOption) =>
    renderRow(option, {
      isSelected: selected !== undefined && isSameModel(selected.choice, option.choice),
      details: (
        <span className="text-xs text-muted tabular-nums">{formatModelDetails(option.model)}</span>
      ),
    });

  return (
    <>
      <nav aria-label="Model views" className="flex flex-col gap-1 border-r border-edge p-2">
        <ViewButton label="Favorites" isOpen={!provider} onOpen={() => setView("favorites")}>
          <HugeiconsIcon icon={StarIcon} className="fill-current text-favorite" />
        </ViewButton>
        <div className="m-1 border-t border-edge" />
        {providers.map(({ id, name }) => (
          <ViewButton key={id} label={name} isOpen={provider?.id === id} onOpen={() => setView(id)}>
            <ProviderLogo id={id} />
          </ViewButton>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col" onKeyDown={handleKeyDown}>
        <input
          ref={searchRef}
          type="search"
          data-picker-search
          aria-label="Search models"
          className="h-10 shrink-0 appearance-none border-b border-edge bg-transparent px-3.5 outline-none placeholder:text-muted"
          placeholder={`Search ${provider?.name ?? "favorites"}…`}
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
        />
        <div key={view} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5">
          {provider ? (
            <ProviderModels provider={provider}>
              {(models) => (
                <Results emptyMessage="No models found">
                  {models
                    .map((model) => createOption(provider, model, selected?.choice.effort ?? null))
                    .filter(matches)
                    .map(renderModel)}
                </Results>
              )}
            </ProviderModels>
          ) : (
            <Results
              emptyMessage={
                search
                  ? "No favorites found"
                  : "Star a model to keep it here with its reasoning level"
              }
            >
              {favoriteOptions.map(renderFavorite)}
            </Results>
          )}
        </div>
      </div>
    </>
  );
}

function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
  if (event.nativeEvent.isComposing) return;
  const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-picker-row]")];
  const search = event.currentTarget.querySelector<HTMLElement>("[data-picker-search]");

  if (event.key === "Enter" && event.target === search) {
    event.preventDefault();
    rows[0]?.click();
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const current = rows.findIndex((row) => row === document.activeElement);
    const next = current + (event.key === "ArrowDown" ? 1 : -1);
    (rows[next] ?? search)?.focus();
  }
}

function Results({
  emptyMessage,
  children,
}: {
  emptyMessage: string;
  children: readonly ReactNode[];
}) {
  return children.length > 0 ? children : <p className="px-2 py-1.5 text-muted">{emptyMessage}</p>;
}

interface ViewButtonProps {
  label: string;
  isOpen: boolean;
  onOpen: () => void;
  children: ReactNode;
}

function ViewButton({ label, isOpen, onOpen, children }: ViewButtonProps) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <IconButton
            aria-label={label}
            aria-pressed={isOpen}
            className="aria-pressed:bg-selected"
            onClick={onOpen}
          />
        }
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Content side="left">{label}</Tooltip.Content>
    </Tooltip.Root>
  );
}
