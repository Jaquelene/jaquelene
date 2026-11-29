import { Popover } from "@base-ui/react/popover";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { popupSurface, positionerProps } from "#ui/popup.ts";

export const Root = Popover.Root;
export const Trigger = Popover.Trigger;

type ContentProps = WithClassName<Popover.Popup.Props> &
  Pick<Popover.Positioner.Props, "side" | "align">;

export function Content({ side, align = "start", className, ...props }: ContentProps) {
  return (
    <Popover.Portal>
      <Popover.Positioner {...positionerProps} side={side} align={align} sideOffset={6}>
        <Popover.Popup {...props} className={cn(popupSurface, "grid gap-3 p-3", className)} />
      </Popover.Positioner>
    </Popover.Portal>
  );
}
