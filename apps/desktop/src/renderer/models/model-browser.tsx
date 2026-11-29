import StarIcon from "@hugeicons-pro/core-stroke-rounded/StarIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { IconButton } from "@jaquelene/ui/icon-button";
import { Tooltip } from "@jaquelene/ui/tooltip";
import { type ReactNode, type RefObject, useState } from "react";
import type { ModelChoice, Provider, ProviderId } from "#bridge/providers.ts";
import { BrandLogo } from "#renderer/brands/brand-logo.tsx";
import { useFavoriteModels } from "#renderer/models/favorite-models.ts";
import { useFavoriteShortcuts } from "#renderer/models/favorite-shortcuts.ts";
import {
  createOption,
  findOption,
  isSameModel,
  type ModelOption,
} from "#renderer/models/model-choice.ts";
import { ModelList } from "#renderer/models/model-list.tsx";
import { ProviderStatus } from "#renderer/models/provider-status.tsx";

type View = "favorites" | ProviderId;

interface Props {
  providers: readonly Provider[];
  selected: ModelOption | undefined;
  searchRef: RefObject<HTMLInputElement | null>;
  onChoose: (choice: ModelChoice) => void;
}

export function ModelBrowser({ providers, ...list }: Props) {
  const { favorites } = useFavoriteModels();
  const shortcuts = useFavoriteShortcuts(providers);
  const [initialFavorites] = useState(favorites);
  const [view, setView] = useState<View | undefined>(
    favorites.length > 0 ? "favorites" : list.selected?.provider.id,
  );
  const provider =
    view === "favorites" ? undefined : (providers.find(({ id }) => id === view) ?? providers[0]);

  const shownFavorites = [
    ...initialFavorites.map(
      (initial) => favorites.find((favorite) => isSameModel(favorite, initial)) ?? initial,
    ),
    ...favorites.filter(
      (favorite) => !initialFavorites.some((initial) => isSameModel(initial, favorite)),
    ),
  ];

  function getShortcut(choice: ModelChoice) {
    const index = shortcuts.findIndex((shortcut) => isSameModel(shortcut, choice));
    return index === -1 ? undefined : `⌘${index + 1}`;
  }

  return (
    <>
      <nav aria-label="Model views" className="flex flex-col gap-1 border-r border-edge p-2">
        <ViewButton label="Favorites" isOpen={!provider} onOpen={() => setView("favorites")}>
          <HugeiconsIcon icon={StarIcon} className="fill-current text-favorite" />
        </ViewButton>
        <div className="m-1 border-t border-edge" />
        {providers.map((item) => (
          <ViewButton
            key={item.id}
            label={item.name}
            isOpen={provider?.id === item.id}
            onOpen={() => setView(item.id)}
          >
            <BrandLogo brand={item} />
          </ViewButton>
        ))}
      </nav>
      {provider ? (
        <ProviderView key={provider.id} provider={provider} {...list} />
      ) : (
        <ModelList
          key="favorites"
          name="favorites"
          options={shownFavorites.flatMap((favorite) => findOption(providers, favorite) ?? [])}
          emptyMessage="Star a model to keep it here with its reasoning level"
          showsEffort
          getShortcut={getShortcut}
          {...list}
        />
      )}
    </>
  );
}

type ListProps = Pick<Props, "selected" | "searchRef" | "onChoose">;

function ProviderView({ provider, ...list }: ListProps & { provider: Provider }) {
  const { models } = provider;
  if (models._tag !== "Ready") return <ProviderStatus provider={provider} status={models._tag} />;

  const effort = list.selected?.choice.effort ?? null;
  return (
    <ModelList
      name={provider.name}
      options={models.models.map((model) => createOption(provider, model, effort))}
      emptyMessage="No models are available with your settings"
      {...list}
    />
  );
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
