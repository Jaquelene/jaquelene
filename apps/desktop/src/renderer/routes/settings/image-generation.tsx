import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { imageModel } from "#bridge/assets.ts";
import { useImageProviders } from "#renderer/assets/image-model.ts";
import { ModelSettingItem } from "#renderer/models/model-setting-item.tsx";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/settings/image-generation")({
  staticData: { title: "Image generation" },
  loader: providers.load,
  component: ImageGenerationSettings,
});

function ImageGenerationSettings() {
  const imageProviders = useImageProviders();

  return (
    <Item.Group>
      <ModelSettingItem
        setting={imageModel}
        providers={imageProviders}
        description="Makes every image. Without one, each chat uses its own model, if it can"
        choosesEffort={false}
      />
    </Item.Group>
  );
}
