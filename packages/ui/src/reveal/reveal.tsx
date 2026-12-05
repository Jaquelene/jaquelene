import { Collapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import type { ReactNode } from "react";

export const revealMotion =
  "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-200 ease-emphasized data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:h-0 data-starting-style:opacity-0";

export interface RevealProps {
  open: boolean;
  className?: string;
  children: ReactNode;
}

export function Reveal({ open, className, children }: RevealProps) {
  return (
    <Collapsible.Root open={open} className="contents">
      <Collapsible.Panel className={cn(revealMotion, className)}>{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}
