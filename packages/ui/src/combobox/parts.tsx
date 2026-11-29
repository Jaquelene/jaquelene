import { Combobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import type { WithClassName } from "#ui/class-name.ts";
import { popupMotion } from "#ui/popup-motion.ts";

export const Root = Combobox.Root;
export const ItemIndicator = Combobox.ItemIndicator;

export function Trigger({ className, ...props }: WithClassName<Combobox.Trigger.Props>) {
  return (
    <Combobox.Trigger
      {...props}
      className={cn(
        "flex h-7 min-w-0 items-center gap-1.5 rounded-full px-2.5 text-xs text-muted hover:bg-hover hover:text-foreground data-disabled:pointer-events-none data-popup-open:bg-hover [&_svg]:size-3.5 [&_svg]:shrink-0",
        className,
      )}
    />
  );
}

export function Content({ className, ...props }: WithClassName<Combobox.Popup.Props>) {
  return (
    <Combobox.Portal>
      <Combobox.Positioner
        className="window-no-drag"
        side="top"
        align="end"
        sideOffset={6}
        collisionPadding={8}
      >
        <Combobox.Popup
          {...props}
          className={cn(
            popupMotion,
            "flex h-[min(24rem,var(--available-height))] w-[min(28rem,var(--available-width))] origin-(--transform-origin) flex-col overflow-hidden rounded-xl bg-overlay shadow-overlay duration-100 outline-none",
            className,
          )}
        />
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}

export function Input({ className, ...props }: WithClassName<Combobox.Input.Props>) {
  return (
    <Combobox.Input
      {...props}
      className={cn(
        "h-10 shrink-0 border-b border-edge bg-transparent px-3.5 outline-none placeholder:text-muted",
        className,
      )}
    />
  );
}

export function Empty({ className, ...props }: WithClassName<Combobox.Empty.Props>) {
  return (
    <Combobox.Empty {...props} className={cn("px-3.5 py-3 text-muted empty:hidden", className)} />
  );
}

export function List({ className, ...props }: WithClassName<Combobox.List.Props>) {
  return (
    <Combobox.List
      {...props}
      className={cn(
        "min-h-0 flex-1 scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 empty:hidden",
        className,
      )}
    />
  );
}

export function Item({ className, ...props }: WithClassName<Combobox.Item.Props>) {
  return (
    <Combobox.Item
      {...props}
      className={cn(
        "flex h-8 items-center gap-3 rounded-lg px-2 text-muted outline-none select-none data-highlighted:bg-hover data-highlighted:text-foreground data-selected:text-foreground [&_svg]:size-3.5 [&_svg]:shrink-0",
        className,
      )}
    />
  );
}
