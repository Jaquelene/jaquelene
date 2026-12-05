import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { insertEmbeds, type Trigger } from "@jaquelene/markdown/editor";
import { getImageName } from "#bridge/images.ts";
import { search } from "#bridge/search.ts";
import { toImageLink } from "#renderer/editor/image-embeds.tsx";
import { type Choice, TriggerMenu } from "#renderer/editor/trigger-menu.tsx";
import { imageFiles, importImages } from "#renderer/images/images.ts";
import { Thumbnail } from "#renderer/images/thumbnail.tsx";
import { useStore } from "#renderer/store.ts";

async function importEmbeds() {
  const added = await importImages();
  return added.length > 0 ? insertEmbeds(added.map(toImageLink)) : undefined;
}

export function ImageMenu({ trigger }: { trigger: Trigger }) {
  const images = useStore(imageFiles) ?? [];
  const matches = search(
    images.map((image) => ({ ...image, label: getImageName(image) })),
    trigger.query.trim(),
  ).map((image): Choice => ({
    id: image.id,
    label: image.label,
    icon: <Thumbnail imageId={image.id} />,
    choose: () => trigger.replace(insertEmbeds([toImageLink(image)])),
  }));
  const importChoice: Choice = {
    id: "import",
    label: "Import from computer…",
    icon: <HugeiconsIcon icon={FolderOpenIcon} />,
    isFallback: true,
    choose: () => trigger.replaceLater(importEmbeds()),
  };

  return (
    <TriggerMenu
      trigger={trigger}
      groups={[{ label: "Images", choices: [...matches, importChoice] }]}
    />
  );
}
