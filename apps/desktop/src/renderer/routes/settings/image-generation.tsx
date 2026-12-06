import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { imageModel } from "#bridge/images.ts";
import { useImageProviders } from "#renderer/images/image-model.ts";
import { ModelSettingItems } from "#renderer/models/model-setting-items.tsx";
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
      <ModelSettingItems
        setting={imageModel}
        providers={imageProviders}
        automaticDescription="Automatic uses each chat’s own model, when it can make images"
        modelDescription="Makes every image, whichever model the chat uses"
        choosesEffort={false}
      />
    </Item.Group>
  );
}
