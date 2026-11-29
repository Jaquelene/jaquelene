import { Schema } from "effect";
import { ModelChoice } from "#bridge/providers.ts";
import { isSameModel } from "#renderer/models/model-choice.ts";
import { createPreference, usePreference } from "#renderer/preferences/preference.ts";

const favoriteModels = createPreference<readonly ModelChoice[]>(
  "chat.favoriteModels",
  Schema.Array(ModelChoice),
  [],
);

export function useFavoriteModels() {
  const [favorites, setFavorites] = usePreference(favoriteModels);
  const isFavorite = (choice: ModelChoice) =>
    favorites.some((favorite) => isSameModel(favorite, choice));

  return {
    favorites,
    isFavorite,
    toggle: (choice: ModelChoice) =>
      setFavorites(
        isFavorite(choice)
          ? favorites.filter((favorite) => !isSameModel(favorite, choice))
          : [...favorites, choice],
      ),
  };
}
