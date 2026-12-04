import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Chip } from "@jaquelene/ui/chip";
import type { Attachment } from "#renderer/assistant/attachment.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";

const icons = { Document: FileTextIcon, Campaign: campaignIcon };

export function AttachmentChip({ attachment }: { attachment: Attachment }) {
  return (
    <Chip
      icon={<HugeiconsIcon icon={icons[attachment.target._tag]} />}
      label={attachment.name}
      className="h-6"
    />
  );
}
