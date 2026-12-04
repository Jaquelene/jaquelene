import FolderOpenIcon from "@hugeicons-pro/core-stroke-rounded/FolderOpenIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { insertEmbeds, type Trigger } from "@jaquelene/markdown/editor";
import { getImageName } from "#bridge/assets.ts";
import { search } from "#bridge/search.ts";
import { assets, assetUrl, importImages } from "#renderer/assets/assets.ts";
import { toImageLink } from "#renderer/editor/image-embeds.tsx";
import { type Choice, TriggerMenu } from "#renderer/editor/trigger-menu.tsx";
import { useStore } from "#renderer/store.ts";

const thumbnailSize = 20;

async function importEmbeds() {
  const added = await importImages();
  return added.length > 0 ? insertEmbeds(added.map(toImageLink)) : undefined;
}

export function ImageMenu({ trigger }: { trigger: Trigger }) {
  const images = useStore(assets) ?? [];
  const matches = search(
    images.map((image) => ({ ...image, label: getImageName(image) })),
    trigger.query.trim(),
  ).map((image): Choice => ({
    id: image.id,
    label: image.label,
    icon: (
      <img
        src={assetUrl(image.id, thumbnailSize)}
        alt=""
        decoding="async"
        className="size-5 shrink-0 rounded-sm bg-fill object-cover"
      />
    ),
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
