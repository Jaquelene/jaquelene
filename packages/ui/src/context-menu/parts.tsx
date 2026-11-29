import { ContextMenu } from "@base-ui/react/context-menu";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { menuSurface, positionerProps } from "#ui/popup.ts";

export const Root = ContextMenu.Root;
export const Trigger = ContextMenu.Trigger;

export function Content({ className, ...props }: WithClassName<ContextMenu.Popup.Props>) {
  return (
    <ContextMenu.Portal>
      <ContextMenu.Positioner {...positionerProps}>
        <ContextMenu.Popup {...props} className={cn(menuSurface, className)} />
      </ContextMenu.Positioner>
    </ContextMenu.Portal>
  );
}
