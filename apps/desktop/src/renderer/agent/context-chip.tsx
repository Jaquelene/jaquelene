import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Chip } from "@jaquelene/ui/chip";
import type { SharedContext } from "#renderer/agent/shared-context.ts";

const icons = { Document: FileTextIcon, Campaign: CompassIcon, CampaignDocument: FileTextIcon };

export function ContextChip({ shared }: { shared: SharedContext }) {
  return (
    <Chip
      icon={<HugeiconsIcon icon={icons[shared.context._tag]} />}
      label={shared.name}
      className="h-6"
    />
  );
}
