import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Chip } from "@jaquelene/ui/chip";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { Attachment } from "#renderer/assistant/attachment.ts";

interface Props {
  attachment: Attachment;
  onRemove?: (() => void) | undefined;
}

export function AttachmentChip({ attachment, onRemove }: Props) {
  return (
    <Chip
      icon={<HugeiconsIcon icon={attachment.icon} />}
      label={attachment.name}
      className={onRemove ? "h-6 pr-0.5" : "h-6"}
    >
      {onRemove && (
        <TooltipButton
          label={`Remove ${attachment.name}`}
          className="size-5 [&_svg]:size-3"
          onClick={onRemove}
        >
          <HugeiconsIcon icon={Cancel01Icon} />
        </TooltipButton>
      )}
    </Chip>
  );
}
