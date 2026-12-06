import { Tooltip } from "@jaquelene/ui/tooltip";
import type { ReactNode } from "react";

export function IconHint({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={<span role="img" aria-label={label} className="flex shrink-0" />}>
        {children}
      </Tooltip.Trigger>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip.Root>
  );
}
