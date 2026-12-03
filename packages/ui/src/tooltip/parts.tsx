import { Tooltip } from "@base-ui/react/tooltip";
import { cn } from "cn";
import type { ComponentProps } from "react";
import type { WithClassName } from "#ui/class-name.ts";
import { type Shortcut as KeyShortcut, shortcutLabel } from "#ui/keyboard/index.ts";
import { popupSurface } from "#ui/popup.ts";

export const Provider = Tooltip.Provider;
export const Trigger = Tooltip.Trigger;

export function Root({ onOpenChange, ...props }: Tooltip.Root.Props) {
  return (
    <Tooltip.Root
      {...props}
      onOpenChange={(open, details) => {
        onOpenChange?.(open, details);
        if (details.reason === "escape-key") details.allowPropagation();
      }}
    />
  );
}

type ContentProps = WithClassName<Tooltip.Popup.Props> & Pick<Tooltip.Positioner.Props, "side">;

export function Content({ side, className, ...props }: ContentProps) {
  return (
    <Tooltip.Portal>
      <Tooltip.Positioner side={side} sideOffset={6} collisionPadding={8}>
        <Tooltip.Popup
          {...props}
          className={cn(
            popupSurface,
            "flex items-center gap-2 rounded-md px-2 py-1 text-xs ease-out data-instant:transition-none",
            className,
          )}
        />
      </Tooltip.Positioner>
    </Tooltip.Portal>
  );
}

interface ShortcutProps extends Omit<ComponentProps<"kbd">, "children"> {
  shortcut: KeyShortcut;
}

export function Shortcut({ shortcut, className, ...props }: ShortcutProps) {
  return (
    <kbd
      {...props}
      className={cn(
        "grid h-4 min-w-4 place-items-center rounded-sm bg-fill px-1 font-sans",
        className,
      )}
    >
      {shortcutLabel(shortcut)}
    </kbd>
  );
}
