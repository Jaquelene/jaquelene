import { HugeiconsIcon } from "@hugeicons/react";
import { Chip } from "@jaquelene/ui/chip";
import type { Attachment } from "#renderer/assistant/attachment.ts";

export function AttachmentChip({ attachment }: { attachment: Attachment }) {
  return (
    <Chip icon={<HugeiconsIcon icon={attachment.icon} />} label={attachment.name} className="h-6" />
  );
}
