import { isCommandKey, labelCommandShortcut } from "@jaquelene/ui/keyboard";
import type { ModelChoice, Provider } from "#bridge/providers.ts";
import { useFavoriteModels } from "#renderer/models/favorite-models.ts";
import { findOption, isSameModel, type ModelSelection } from "#renderer/models/model-choice.ts";
import { useWindowKeyDown } from "#renderer/use-window-key-down.ts";

const shortcutCount = 9;

function useChoicesWithShortcuts(providers: readonly Provider[]) {
  const { favorites } = useFavoriteModels();
  return favorites
    .flatMap((favorite) => findOption(providers, favorite)?.choice ?? [])
    .slice(0, shortcutCount);
}

export function useFavoriteShortcuts({ providers, choose }: ModelSelection) {
  const choices = useChoicesWithShortcuts(providers);

  useWindowKeyDown((event) => {
    if (!isCommandKey(event) || event.altKey || event.shiftKey) return;
    const choice = choices[Number(event.key) - 1];
    if (!choice) return;
    event.preventDefault();
    choose(choice);
  });
}

export function useFavoriteShortcutLabels(providers: readonly Provider[]) {
  const choices = useChoicesWithShortcuts(providers);

  return (choice: ModelChoice) => {
    const index = choices.findIndex((other) => isSameModel(other, choice));
    return index === -1 ? undefined : labelCommandShortcut(String(index + 1));
  };
}
