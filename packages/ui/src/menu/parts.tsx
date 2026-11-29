import { Menu } from "@base-ui/react/menu";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { popupMotion } from "#ui/popup-motion.ts";

export const Root = Menu.Root;
export const Trigger = Menu.Trigger;

type ContentProps = WithClassName<Menu.Popup.Props> & Pick<Menu.Positioner.Props, "side" | "align">;

export function Content({ side, align = "start", className, ...props }: ContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner
        className="window-no-drag"
        side={side}
        align={align}
        sideOffset={4}
        collisionPadding={8}
      >
        <Menu.Popup
          {...props}
          className={cn(
            popupMotion,
            "min-w-44 origin-(--transform-origin) rounded-xl bg-overlay p-1 shadow-overlay duration-100 outline-none",
            className,
          )}
        />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

export function Item({ className, ...props }: WithClassName<Menu.Item.Props>) {
  return (
    <Menu.Item
      {...props}
      className={cn(
        "flex h-8 items-center gap-2.5 rounded-lg px-2.5 outline-none select-none data-highlighted:bg-hover [&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
    />
  );
}
