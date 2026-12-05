import { Item } from "@jaquelene/ui/item";
import { createFileRoute } from "@tanstack/react-router";
import { imageModel } from "#bridge/images.ts";
import { useImageProviders } from "#renderer/images/image-model.ts";
import { ModelSettingItem } from "#renderer/models/model-setting-item.tsx";
import { providers } from "#renderer/providers/providers.ts";

export const Route = createFileRoute("/settings/images")({
  staticData: { title: "Images" },
  loader: providers.load,
  component: ImageSettings,
});

function ImageSettings() {
  const imageProviders = useImageProviders();

  return (
    <Item.Group>
      <ModelSettingItem
        setting={imageModel}
        providers={imageProviders}
        description="Makes images in every chat, even when the chat’s own model can’t"
      />
    </Item.Group>
  );
}
