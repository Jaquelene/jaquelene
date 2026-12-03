import Cancel01Icon from "@hugeicons-pro/core-stroke-rounded/Cancel01Icon";
import CompassIcon from "@hugeicons-pro/core-stroke-rounded/CompassIcon";
import FileTextIcon from "@hugeicons-pro/core-stroke-rounded/FileTextIcon";
import { HugeiconsIcon } from "@hugeicons/react";
import { TooltipButton } from "@jaquelene/ui/tooltip-button";
import type { AgentContext } from "#bridge/agent.ts";

const icons = { Document: FileTextIcon, Campaign: CompassIcon } as const;

interface Props {
  context: AgentContext;
  name: string;
  onRemove: () => void;
}

export function ContextChip({ context, name, onRemove }: Props) {
  return (
    <span className="group/chip flex h-6 min-w-0 items-center gap-1.5 text-muted">
      <HugeiconsIcon icon={icons[context._tag]} className="size-4 shrink-0" />
      <span className="truncate">{name}</span>
      <TooltipButton
        label={`Don’t share ${name}`}
        className="size-5 opacity-0 group-hover/chip:opacity-100 focus-visible:opacity-100 [&_svg]:size-3"
        onClick={onRemove}
      >
        <HugeiconsIcon icon={Cancel01Icon} />
      </TooltipButton>
    </span>
  );
}
