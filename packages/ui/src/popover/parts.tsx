import { Popover } from "@base-ui/react/popover";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { popup } from "#ui/popup.ts";

export const Root = Popover.Root;
export const Trigger = Popover.Trigger;

type ContentProps = WithClassName<Popover.Popup.Props> &
  Pick<Popover.Positioner.Props, "side" | "align">;

export function Content({ side, align, className, ...props }: ContentProps) {
  return (
    <Popover.Portal>
      <Popover.Positioner side={side} align={align} sideOffset={6} collisionPadding={8}>
        <Popover.Popup
          {...props}
          className={cn(popup, "grid gap-3 rounded-lg p-3 shadow-lg outline-none", className)}
        />
      </Popover.Positioner>
    </Popover.Portal>
  );
}

export function Title({ className, ...props }: WithClassName<Popover.Title.Props>) {
  return <Popover.Title {...props} className={cn("font-medium", className)} />;
}
