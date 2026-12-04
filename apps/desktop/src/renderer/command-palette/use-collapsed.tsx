import ArrowDown01Icon from "@hugeicons-pro/core-stroke-rounded/ArrowDown01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Command } from "@jaquelene/ui/command-list";
import { useState } from "react";

const collapsedLimit = 5;

export function useCollapsed(id: string, commands: readonly Command[]) {
  const [isExpanded, setIsExpanded] = useState(false);
  if (isExpanded || commands.length <= collapsedLimit + 1) return commands;
  const showMore: Command = {
    id: `${id}-show-more`,
    label: `Show ${commands.length - collapsedLimit} more`,
    icon: <HugeiconsIcon icon={ArrowDown01Icon} />,
    staysOpen: true,
    run: () => setIsExpanded(true),
  };
  return [...commands.slice(0, collapsedLimit), showMore];
}
