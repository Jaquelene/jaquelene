import type { Provider } from "#bridge/providers.ts";
import { useFavoriteModels } from "#renderer/models/favorite-models.ts";
import { findOption, type ModelSelection } from "#renderer/models/model-choice.ts";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

const shortcutCount = 9;

export function useFavoriteShortcuts(providers: readonly Provider[]) {
  const { favorites } = useFavoriteModels();
  return favorites
    .flatMap((favorite) => findOption(providers, favorite)?.choice ?? [])
    .slice(0, shortcutCount);
}

export function useFavoriteShortcutKeys({ providers, choose }: ModelSelection) {
  const shortcuts = useFavoriteShortcuts(providers);

  useWindowKeyDown((event) => {
    if (!event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const choice = shortcuts[Number(event.key) - 1];
    if (!choice) return;
    event.preventDefault();
    choose(choice);
  });
}
