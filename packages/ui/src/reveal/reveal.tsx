import type { ReactNode } from "react";
import * as Collapsible from "#ui/collapsible/parts.tsx";

export interface RevealProps {
  open: boolean;
  className?: string;
  children: ReactNode;
}

export function Reveal({ open, className, children }: RevealProps) {
  return (
    <Collapsible.Root open={open} className="contents">
      <Collapsible.Panel className={className}>{children}</Collapsible.Panel>
    </Collapsible.Root>
  );
}
