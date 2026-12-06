import { type Shortcut, shortcutLabel } from "@jaquelene/ui/keyboard";
import { isSameModel, type ModelChoice, type Provider } from "#bridge/providers.ts";
import { useFavoriteModels } from "#renderer/models/favorite-models.ts";
import { findOption, type ModelSelection } from "#renderer/models/model-choice.ts";
import { useShortcuts } from "#renderer/use-shortcut.ts";

const shortcutCount = 9;

function favoriteShortcut(index: number): Shortcut {
  return { key: String(index + 1), command: true };
}

function useChoicesWithShortcuts(providers: readonly Provider[]) {
  const { favorites } = useFavoriteModels();
  return favorites
    .flatMap((favorite) => findOption(providers, favorite)?.choice ?? [])
    .slice(0, shortcutCount);
}

export function useFavoriteShortcuts({ providers, choose }: ModelSelection) {
  const choices = useChoicesWithShortcuts(providers);

  useShortcuts(
    choices.map((_, index) => favoriteShortcut(index)),
    (index) => {
      const choice = choices[index];
      if (choice) choose(choice);
    },
  );
}

export function useFavoriteShortcutLabels(providers: readonly Provider[]) {
  const choices = useChoicesWithShortcuts(providers);

  return (choice: ModelChoice) => {
    const index = choices.findIndex((other) => isSameModel(other, choice));
    return index === -1 ? undefined : shortcutLabel(favoriteShortcut(index));
  };
}
