import Image01Icon from "@hugeicons-pro/core-stroke-rounded/Image01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@jaquelene/ui/button";
import { assetUrl } from "#renderer/assets/assets.ts";
import { imagePicker } from "#renderer/assets/image-picker.tsx";

const previewWidth = 640;

interface Props {
  coverId: string | null;
  onChange: (coverId: string | null) => void;
}

export function ScenarioCoverField({ coverId, onChange }: Props) {
  function choose() {
    imagePicker.openWithPayload({
      title: "Choose cover",
      action: "Use as cover",
      selectedId: coverId ?? undefined,
      onPick: ({ id }) => onChange(id),
    });
  }

  if (!coverId) {
    return (
      <Button className="justify-self-start" onClick={choose}>
        <HugeiconsIcon icon={Image01Icon} />
        Add cover
      </Button>
    );
  }

  return (
    <div className="grid gap-2">
      <button
        type="button"
        aria-label="Change cover"
        className="overflow-hidden rounded-xl outline-offset-2"
        onClick={choose}
      >
        <img
          src={assetUrl(coverId, previewWidth)}
          alt=""
          decoding="async"
          className="aspect-video w-full object-cover"
        />
      </button>
      <div className="flex gap-2">
        <Button onClick={choose}>Change</Button>
        <Button variant="ghost" onClick={() => onChange(null)}>
          Remove
        </Button>
      </div>
    </div>
  );
}
