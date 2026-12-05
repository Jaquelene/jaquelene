import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { imageModelStore } from "#renderer/images/image-model.ts";
import { keepCapable } from "#renderer/models/model-choice.ts";
import { ModelSettingItem } from "#renderer/models/model-setting-item.tsx";
import { providers } from "#renderer/providers/providers.ts";
import { useStore } from "#renderer/store.ts";

export const Route = createFileRoute("/settings/images")({
  staticData: { title: "Images" },
  loader: providers.load,
  component: ImageSettings,
});

function ImageSettings() {
  const all = useStore(providers);
  const imageProviders = useMemo(
    () =>
      keepCapable(all ?? [], "imageGeneration").filter(
        ({ models }) => models._tag !== "Ready" || models.models.length > 0,
      ),
    [all],
  );

  return (
    <Item.Group>
      <ModelSettingItem
        preference={imageModelStore}
        providers={imageProviders}
        label="Model"
        description="Makes images in every chat, even when the chat’s own model can’t"
        emptyLabel="Chat’s own model"
      />
    </Item.Group>
  );
}
