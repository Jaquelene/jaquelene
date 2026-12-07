import { ContextMenu } from "@base-ui/react/context-menu";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { Body, type BodyChildren, Filter } from "#ui/menu/filter.tsx";
import { menuSurface, positionerProps } from "#ui/popup.ts";

export function Root({ onOpenChange, ...props }: ContextMenu.Root.Props) {
  return (
    <Filter onOpenChange={onOpenChange}>
      {(resetOnOpen) => <ContextMenu.Root {...props} onOpenChange={resetOnOpen} />}
    </Filter>
  );
}

export const Trigger = ContextMenu.Trigger;

type ContentProps = Omit<WithClassName<ContextMenu.Popup.Props>, "children"> & {
  children: BodyChildren;
};

export function Content({ className, children, ...props }: ContentProps) {
  return (
    <ContextMenu.Portal>
      <ContextMenu.Positioner {...positionerProps}>
        <ContextMenu.Popup {...props} className={cn(menuSurface, className)}>
          <Body>{children}</Body>
        </ContextMenu.Popup>
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  );
}
